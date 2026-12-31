from datetime import datetime, timedelta, timezone as tz
from unittest.mock import patch

from django.utils import timezone
from rest_framework.test import APITestCase

from users.models import User

from .models import Ad, AdLike, AdView
from .tests import make_advertiser


class ResultsTests(APITestCase):
    url = "/api/company/results"

    def setUp(self):
        self.advertiser = make_advertiser()
        self.client.force_authenticate(self.advertiser)
        self.users = [
            User.objects.create_user(name, f"{name}@example.com", "s3cret-pass")
            for name in ("alice", "bob")
        ]
        self.ad = self.make_ad(self.advertiser)
        self.today = timezone.localdate()

    def make_ad(self, advertiser):
        return Ad.objects.create(
            company=advertiser.company, text="Hi", link="https://a.example/", budget=10, price=5
        )

    def view(self, ad, user, days_ago=0, opened=False):
        AdView.objects.create(
            ad=ad, user=self.users[user], day=self.today - timedelta(days=days_ago),
            opened_at=timezone.now() if opened else None,
        )

    def like(self, ad, user, days_ago=0):
        like = AdLike.objects.create(ad=ad, user=self.users[user])
        AdLike.objects.filter(pk=like.pk).update(
            created_at=timezone.now() - timedelta(days=days_ago)
        )

    def get(self, status=200, **params):
        response = self.client.get(self.url, params)
        self.assertEqual(response.status_code, status, response.data)
        return response.data

    def numbers(self, row):
        return row["views"], row["clicks"], row["likes"]

    def test_every_day_of_the_period_even_without_results(self):
        for params, count in (({}, 30), ({"days": 30}, 30), ({"days": 7}, 7)):
            data = self.get(**params)
            self.assertEqual(
                [row["day"] for row in data["days"]],
                [self.today - timedelta(days=i) for i in reversed(range(count))],
            )
            self.assertEqual({self.numbers(row) for row in data["days"]}, {(0, 0, 0)})
            self.assertEqual(data["promotions"], [])

    def test_counts_per_day_and_per_ad(self):
        other = self.make_ad(self.advertiser)
        self.view(self.ad, 0, opened=True)
        self.view(self.ad, 1)
        self.view(self.ad, 0, days_ago=6)
        self.view(self.ad, 0, days_ago=7)
        self.view(other, 0)
        self.like(self.ad, 0)
        self.like(other, 1, days_ago=2)

        data = self.get(days=7)
        self.assertEqual(self.numbers(data["days"][-1]), (3, 1, 1))
        self.assertEqual(self.numbers(data["days"][-3]), (0, 0, 1))
        self.assertEqual(self.numbers(data["days"][0]), (1, 0, 0))
        totals = {row["id"]: self.numbers(row) for row in data["promotions"]}
        self.assertEqual(totals, {self.ad.id: (3, 1, 1), other.id: (1, 0, 1)})

        # One ad per day, but still the totals of each
        one = self.get(days=7, promotion=other.id)
        self.assertEqual(self.numbers(one["days"][-1]), (1, 0, 0))
        self.assertCountEqual(one["promotions"], data["promotions"])

    def test_deleted_ads_only_count_in_the_total(self):
        self.view(self.ad, 0)
        Ad.objects.update(deleted=True)
        data = self.get()
        self.assertEqual(self.numbers(data["days"][-1]), (1, 0, 0))
        self.assertEqual(data["promotions"], [])
        self.get(status=404, promotion=self.ad.id)

    def test_views_of_accounts_that_are_gone_still_count(self):
        self.view(self.ad, 0)
        self.view(self.ad, 1)
        User.objects.filter(pk__in=[user.pk for user in self.users]).delete()
        self.assertEqual(self.numbers(self.get()["days"][-1]), (2, 0, 0))

    def test_a_like_just_before_midnight_utc(self):
        self.like(self.ad, 0)
        AdLike.objects.update(created_at=datetime(2026, 12, 30, 23, 59, 59, tzinfo=tz.utc))
        with patch("ads.results.timezone.localdate", return_value=datetime(2026, 12, 31).date()):
            data = self.get(days=7)
        self.assertEqual([row["likes"] for row in data["days"][-2:]], [1, 0])

    def test_nothing_of_other_companies(self):
        rival = make_advertiser("rival")
        ad = self.make_ad(rival)
        self.view(ad, 0)
        self.like(ad, 0)
        data = self.get()
        self.assertEqual(self.numbers(data["days"][-1]), (0, 0, 0))
        self.assertEqual(data["promotions"], [])
        self.get(status=404, promotion=ad.id)

    def test_only_for_advertisers(self):
        self.client.force_authenticate(self.users[0])
        self.get(status=403)
        self.client.force_authenticate(None)
        self.get(status=401)

    def test_wrong_parameters(self):
        self.get(status=400, days=8)
        self.get(status=400, days="x")
        self.get(status=400, promotion="x")

    def test_same_number_of_queries_for_more_ads(self):
        for _ in range(3):
            ad = self.make_ad(self.advertiser)
            self.view(ad, 0)
            self.like(ad, 1)
        with self.assertNumQueries(3):
            self.get()
