from datetime import timedelta
from io import StringIO

from django.core.management import call_command
from django.db.models import RestrictedError
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APITestCase

from backend.testing import TemporaryMediaMixin, make_photo
from posts.models import Media, Post
from users.models import User

from .models import Ad
from .tests import make_advertiser


class AdTests(TemporaryMediaMixin, APITestCase):
    url = "/api/company/promotions"
    data = {"text": "See the hidden side of every leaf.", "link": "https://fieldlens.example/a",
            "budget": "10.00"}

    def setUp(self):
        super().setUp()
        self.user = make_advertiser()
        self.client.force_authenticate(self.user)

    def upload(self):
        response = self.client.post("/api/media", {"file": make_photo()}, format="multipart")
        self.assertEqual(response.status_code, 201, response.data)
        return response.data["id"]

    def create(self, *media, status=201, **changes):
        data = {**self.data, "media": [{"id": media_id} for media_id in media], **changes}
        response = self.client.post(self.url, data, format="json")
        self.assertEqual(response.status_code, status, response.data)
        return response.data

    def change(self, ad, status=200, **changes):
        response = self.client.patch(f"{self.url}/{ad['id']}", changes, format="json")
        self.assertEqual(response.status_code, status, response.data)
        return response.data

    def act(self, ad, action):
        return self.client.patch(f"{self.url}/{ad['id']}?action={action}")

    def set_status(self, ad, status, note=""):
        Ad.objects.filter(id=ad["id"]).update(status=status, review_note=note)

    def media_ids(self, ad):
        return [media["id"] for media in ad["media"]]

    def test_create_with_photos_in_order(self):
        first, second = self.upload(), self.upload()
        ad = self.create(second, first, status=201)

        self.assertEqual(self.media_ids(ad), [second, first])
        self.assertTrue(ad["media"][0]["url"].startswith("http://testserver/media/"))
        self.assertEqual(ad["status"], "in_review")
        self.assertEqual(self.client.get(self.url).data, [ad])

    def test_status_cannot_be_sent(self):
        ad = self.create(status=201)
        self.assertEqual(self.change(ad, **{"review_note": "x"})["review_note"], "")
        response = self.client.patch(f"{self.url}/{ad['id']}", {"status": "running"})
        self.assertEqual(response.data["status"], "in_review")

    def test_checks_text_and_link(self):
        for changes in (
            {"text": ""},
            {"text": "x" * 281},
            {"link": ""},
            {"link": "javascript:alert(1)"},
            {"link": "ftp://fieldlens.example/a"},
            {"link": "https://bank.example@evil.example/"},
            {"link": "fieldlens"},
        ):
            with self.subTest(changes):
                self.assertEqual(list(self.create(status=400, **changes)), list(changes))
        self.assertFalse(Ad.objects.exists())

    def test_uploads_must_be_free_and_their_own(self):
        used = self.upload()
        self.create(used)
        free = self.upload()
        member = User.objects.create_user("alice")
        self.client.force_authenticate(member)
        someone_elses = self.upload()
        self.client.force_authenticate(self.user)

        for ids in ([used], [someone_elses], [9999], [free, free], [free, used]):
            with self.subTest(ids):
                self.assertEqual(list(self.create(*ids, status=400)), ["media"])
        self.assertEqual(list(self.create(*[self.upload() for _ in range(5)], status=400)), ["media"])
        self.assertEqual(Ad.objects.count(), 1)

    def test_video_is_not_combined(self):
        video, photo = self.upload(), self.upload()
        Media.objects.filter(id=video).update(kind=Media.Kind.VIDEO)
        self.create(video, photo, status=400)
        self.create(video)

    def test_a_post_cannot_take_the_photo_of_an_ad(self):
        photo = self.upload()
        self.create(photo)
        # Not possible with today's accounts, so the type is changed here
        User.objects.filter(id=self.user.id).update(account_type=User.AccountType.USER)
        self.client.force_authenticate(User.objects.get(id=self.user.id))
        response = self.client.post(
            "/api/post", {"content": "Hi", "media": [{"id": photo}]}, format="json"
        )
        self.assertEqual(response.status_code, 400)
        self.assertFalse(Post.objects.exists())

    def test_cleanup_keeps_photos_of_ads(self):
        kept, removed, unused = self.upload(), self.upload(), self.upload()
        ad = self.create(kept, removed)
        self.change(ad, media=[{"id": kept}])
        Media.objects.update(created_at=timezone.now() - timedelta(days=2))

        call_command("delete_unused_media", stdout=StringIO())

        self.assertEqual([media.id for media in Media.objects.all()], [kept])
        self.assertEqual(self.client.delete(f"/api/media/{kept}").status_code, 404)
        with self.assertRaises(RestrictedError):
            Media.objects.get(id=kept).delete()

    def test_whole_account_can_be_deleted(self):
        self.create(self.upload())
        self.user.delete()
        self.assertFalse(Ad.objects.exists() or Media.objects.exists())

    def test_a_changed_ad_is_reviewed_again(self):
        kept, added = self.upload(), self.upload()
        ad = self.create(kept)
        for changes in (
            {"text": "New"},
            {"link": "https://other.example/"},
            {"media": [{"id": added}, {"id": kept}]},
            {"media": []},
        ):
            with self.subTest(changes):
                self.set_status(ad, "rejected", "Too vague")
                changed = self.change(ad, **changes)
                self.assertEqual((changed["status"], changed["review_note"]), ("in_review", ""))

    def test_saving_without_changes_keeps_it_running(self):
        photo = self.upload()
        ad = self.create(photo)
        self.set_status(ad, "running")
        self.assertEqual(
            self.change(ad, **self.data, media=[{"id": photo}])["status"], "running"
        )

    def test_failed_change_saves_nothing(self):
        photo = self.upload()
        ad = self.create(photo)
        self.set_status(ad, "running")
        self.change(ad, status=400, text="New", media=[{"id": 9999}])
        after = self.client.get(f"{self.url}/{ad['id']}").data
        self.assertEqual((after["text"], after["status"]), (self.data["text"], "running"))
        self.assertEqual(self.media_ids(after), [photo])

    def test_pause_and_resume(self):
        ad = self.create()
        # Not a way around the review
        for status in ("in_review", "rejected"):
            self.set_status(ad, status)
            self.assertEqual(self.act(ad, "pause").status_code, 400)
            self.assertEqual(self.act(ad, "resume").status_code, 400)
        self.set_status(ad, "running")
        self.assertEqual(self.act(ad, "pause").data["status"], "paused")
        self.assertEqual(self.act(ad, "resume").data["status"], "running")
        self.assertEqual(self.act(ad, "approve").status_code, 400)

    def test_delete(self):
        ad = self.create()
        self.assertEqual(self.client.delete(f"{self.url}/{ad['id']}").status_code, 204)
        self.assertEqual(self.client.get(self.url).data, [])
        self.assertTrue(Ad.objects.get().deleted)

    def test_only_their_own(self):
        ad = self.create()
        self.client.force_authenticate(make_advertiser("other"))
        self.assertEqual(self.client.get(self.url).data, [])
        for method in ("get", "patch", "delete"):
            response = getattr(self.client, method)(f"{self.url}/{ad['id']}")
            self.assertEqual(response.status_code, 404)
        self.client.force_authenticate(User.objects.create_user("alice"))
        self.assertEqual(self.client.get(self.url).status_code, 403)
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get(self.url).status_code, 401)

    def test_list_needs_few_queries(self):
        self.create(self.upload())
        self.create(self.upload(), self.upload())
        with self.assertNumQueries(3):  # ads, ad_media, media
            self.client.get(self.url)


class ReviewTests(TemporaryMediaMixin, APITestCase):
    """Approving and rejecting in Django's admin."""

    def setUp(self):
        super().setUp()
        self.ad = Ad.objects.create(
            company=make_advertiser().company, text="<b>Hi</b>", link="https://a.example/",
            budget=10, price="2.97",
        )
        self.url = reverse("admin:ads_ad_change", args=[self.ad.id])
        self.client.force_login(User.objects.create_superuser("admin", password="pass"))

    def review(self, status, note="", version=None):
        version = version or self.ad.updated_at.isoformat()
        data = {"status": status, "review_note": note, "version": version}
        response = self.client.post(self.url, data)
        self.ad.refresh_from_db()
        return response

    def test_page_shows_the_ad(self):
        page = self.client.get(self.url)
        self.assertContains(page, "&lt;b&gt;Hi&lt;/b&gt;")
        self.assertContains(page, 'href="https://a.example/"')
        # What decides the price
        self.assertContains(page, "Science")
        self.assertContains(page, "2.97")
        self.assertEqual(self.client.get(reverse("admin:ads_ad_changelist")).status_code, 200)
        self.assertEqual(self.client.get(reverse("admin:ads_ad_add")).status_code, 403)

    def test_approve(self):
        self.assertEqual(self.review("running").status_code, 302)
        self.assertEqual(self.ad.status, "running")

    def test_reject_needs_a_reason(self):
        self.assertContains(self.review("rejected"), "Tell the advertiser what is wrong.")
        self.assertEqual(self.ad.status, "in_review")
        self.review("rejected", "The link doesn't work.")
        self.assertEqual((self.ad.status, self.ad.review_note), ("rejected", "The link doesn't work."))

    def test_cannot_approve_a_version_nobody_saw(self):
        seen = self.ad.updated_at.isoformat()
        self.ad.text = "Something else"
        self.ad.save()
        self.assertContains(self.review("running", version=seen), "has just changed this ad")
        self.assertEqual(self.ad.status, "in_review")
