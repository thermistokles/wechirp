from datetime import timedelta
from unittest.mock import patch

from django.utils import timezone
from rest_framework.test import APITestCase

from posts.models import Media
from users.models import User

from . import feed
from .models import Ad, AdMedia, AdView
from .tests import make_advertiser


class FeedAdTests(APITestCase):
    url = "/api/promotions"

    def setUp(self):
        self.advertiser = make_advertiser()
        self.user = User.objects.create_user("alice", "alice@example.com", "s3cret-pass")
        self.client.force_authenticate(self.user)
        self.ad = self.make_ad()

    def make_ad(self, **changes):
        data = {"text": "Hello", "link": "https://a.example/", "status": Ad.Status.RUNNING,
                "budget": 10, "price": 5}
        return Ad.objects.create(company=self.advertiser.company, **{**data, **changes})

    def get_ads(self):
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, 200, response.data)
        return response.data

    def act(self, action, ad=None, **data):
        url = f"{self.url}/{(ad or self.ad).pk}?action={action}"
        return self.client.patch(url, data, format="json")

    def token(self):
        return self.get_ads()[0]["token"]

    def test_shows_what_people_need_and_no_more(self):
        media = Media.objects.create(owner=self.advertiser, file="a.webp", width=4, height=3)
        AdMedia.objects.create(ad=self.ad, media=media)
        [ad] = self.get_ads()

        self.assertEqual(
            set(ad),
            {"id", "company_name", "avatar", "text", "link", "media", "like_count", "liked",
             "token"},
        )
        self.assertEqual(ad["company_name"], "Fieldlens")
        self.assertEqual([item["id"] for item in ad["media"]], [media.id])

    def test_only_running_ads(self):
        for status in (Ad.Status.IN_REVIEW, Ad.Status.PAUSED, Ad.Status.REJECTED):
            self.make_ad(status=status)
        self.make_ad(deleted=True)
        self.assertEqual([ad["id"] for ad in self.get_ads()], [self.ad.id])

        User.objects.filter(pk=self.advertiser.pk).update(deleted=True)
        self.assertEqual(self.get_ads(), [])

    def test_unseen_ads_come_first(self):
        other = self.make_ad()
        self.act("seen", token=feed.make_token(self.ad, self.user))
        for _ in range(5):
            self.assertEqual([ad["id"] for ad in self.get_ads()], [other.id, self.ad.id])

    def test_same_number_of_queries_for_more_ads(self):
        with self.assertNumQueries(2):
            self.get_ads()
        for _ in range(3):
            self.make_ad()
        with self.assertNumQueries(2):
            self.get_ads()

    def test_only_for_members(self):
        self.client.force_authenticate(self.advertiser)
        self.assertEqual(self.client.get(self.url).status_code, 403)
        self.assertEqual(self.act("like").status_code, 403)
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get(self.url).status_code, 401)

    def test_like_and_unlike(self):
        self.ad.likes.add(User.objects.create_user("bob", "bob@example.com", "s3cret-pass"))
        for action, count, liked in (
            ("like", 2, True), ("like", 2, True), ("unlike", 1, False), ("unlike", 1, False),
        ):
            self.assertEqual(self.act(action).status_code, 204)
            [ad] = self.get_ads()
            self.assertEqual((ad["like_count"], ad["liked"]), (count, liked))

    def test_a_view_counts_once_per_day(self):
        token = self.token()
        self.assertEqual(self.act("seen", token=token).status_code, 204)
        self.assertEqual(self.act("seen", token=token).status_code, 204)
        self.assertEqual(AdView.objects.count(), 1)
        self.assertIsNone(AdView.objects.get().opened_at)

        tomorrow = timezone.localdate() + timedelta(days=1)
        with patch("ads.feed.timezone.localdate", return_value=tomorrow):
            self.act("seen", token=token)
        self.assertEqual(AdView.objects.count(), 2)

    def test_opening_counts_once_and_also_as_a_view(self):
        token = self.token()
        self.act("opened", token=token)
        first = AdView.objects.get().opened_at
        self.assertIsNotNone(first)
        self.act("opened", token=token)
        self.act("seen", token=token)
        self.assertEqual(AdView.objects.get().opened_at, first)

    def test_views_need_the_token_of_this_ad_and_user(self):
        bob = User.objects.create_user("bob", "bob@example.com", "s3cret-pass")
        wrong = [
            {},
            {"token": None},
            {"token": ["x"]},
            {"token": "x"},
            {"token": feed.make_token(self.ad, bob)},
            {"token": feed.make_token(self.make_ad(), self.user)},
        ]
        for data in wrong:
            for action in ("seen", "opened"):
                with self.subTest(data=data, action=action):
                    self.assertEqual(self.act(action, **data).status_code, 400)

        token = feed.make_token(self.ad, self.user)
        with patch("ads.feed.TOKEN_AGE", -1):
            self.assertEqual(self.act("seen", token=token).status_code, 400)
        self.assertFalse(AdView.objects.exists())

    def test_nothing_counts_after_pausing(self):
        token = self.token()
        Ad.objects.update(status=Ad.Status.PAUSED)
        for action in ("seen", "opened", "like"):
            self.assertEqual(self.act(action, token=token).status_code, 404)
        self.assertFalse(AdView.objects.exists())

    def test_unknown_action(self):
        self.assertEqual(self.act("share").status_code, 400)
        self.assertEqual(self.client.patch(f"{self.url}/{self.ad.pk}").status_code, 400)

    def test_views_stay_when_the_account_is_gone(self):
        self.act("seen", token=self.token())
        self.user.delete()
        self.assertIsNone(AdView.objects.get().user)
