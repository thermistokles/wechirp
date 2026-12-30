from datetime import timedelta
from io import StringIO
from unittest import mock

from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from django.db import connection
from django.test.utils import CaptureQueriesContext
from django.utils import timezone
from PIL import Image
from rest_framework import status
from rest_framework.test import APITestCase

from backend.testing import TemporaryMediaMixin, make_photo
from users.models import User

from .models import Media, Post


class PostLikeTests(APITestCase):
    url = "/api/post"

    def setUp(self):
        self.author = User.objects.create_user(username="author", password="pass")
        self.reader = User.objects.create_user(username="reader", password="pass")
        self.other = User.objects.create_user(username="other", password="pass")
        self.post = Post.objects.create(user=self.author, content="<p>Hello</p>")
        self.client.force_authenticate(self.reader)

    def like(self, action="like", **data):
        return self.client.patch(
            f"{self.url}?action={action}", {"post_id": self.post.id, **data}, format="json"
        )

    def test_like_uses_logged_in_user(self):
        response = self.like()

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(list(self.post.likes.all()), [self.reader])

    def test_user_id_in_body_is_ignored(self):
        response = self.like(user_id=self.other.id)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(list(self.post.likes.all()), [self.reader])

    def test_cannot_unlike_for_someone_else(self):
        self.post.likes.add(self.other)

        response = self.like(action="unlike", user_id=self.other.id)

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn(self.other, self.post.likes.all())

    def test_unlike(self):
        self.post.likes.add(self.reader)

        response = self.like(action="unlike")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertFalse(self.post.likes.exists())

    def test_like_twice(self):
        self.like()

        response = self.like()

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(self.post.likes.count(), 1)

    def test_unknown_post(self):
        response = self.client.patch(f"{self.url}?action=like", {"post_id": 99999}, format="json")

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_missing_post_id(self):
        response = self.client.patch(f"{self.url}?action=like", {}, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("post_id", response.data)

    def test_requires_login(self):
        self.client.force_authenticate(None)

        response = self.like()

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertFalse(self.post.likes.exists())


class PostListTests(APITestCase):
    url = "/api/post"

    def setUp(self):
        self.alice = User.objects.create_user(username="alice", password="pass")
        self.bob = User.objects.create_user(username="bob", password="pass")
        self.old = Post.objects.create(user=self.alice, content="<p>old</p>")
        self.new = Post.objects.create(user=self.bob, content="<p>new</p>")
        self.newest = Post.objects.create(user=self.alice, content="<p>newest</p>")
        Post.objects.create(user=self.alice, content="<p>gone</p>", deleted=True)
        self.client.force_authenticate(self.bob)

    def ids(self, response):
        return [post["id"] for post in response.data["results"]]

    def test_newest_first_without_deleted(self):
        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(self.ids(response), [self.newest.id, self.new.id, self.old.id])

    def test_filter_by_user(self):
        response = self.client.get(self.url, {"user_id": self.alice.id})

        self.assertEqual(self.ids(response), [self.newest.id, self.old.id])

    def test_invalid_user_id(self):
        response = self.client.get(self.url, {"user_id": "abc"})

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_paginated_with_cursor(self):
        first = self.client.get(self.url, {"page_size": 2})

        self.assertEqual(self.ids(first), [self.newest.id, self.new.id])
        self.assertIsNone(first.data["previous"])
        self.assertIsNotNone(first.data["next"])

        second = self.client.get(first.data["next"])

        self.assertEqual(self.ids(second), [self.old.id])
        self.assertIsNone(second.data["next"])

    def test_new_post_does_not_shift_next_page(self):
        first = self.client.get(self.url, {"page_size": 2})
        Post.objects.create(user=self.bob, content="<p>newer still</p>")

        second = self.client.get(first.data["next"])

        self.assertEqual(self.ids(second), [self.old.id])

    def test_comment_count(self):
        response = self.client.get(self.url)

        self.assertEqual(response.data["results"][0]["comment_count"], 0)


class PhotoTests(TemporaryMediaMixin, APITestCase):
    def setUp(self):
        super().setUp()
        self.author = User.objects.create_user(username="author", password="pass")
        self.other = User.objects.create_user(username="other", password="pass")
        self.client.force_authenticate(self.author)

    def upload(self, photo=None):
        return self.client.post("/api/media", {"file": photo or make_photo()})

    def post(self, *media, content=""):
        return self.client.post("/api/post", {"content": content, "media": media}, format="json")

    def open_photo(self, media_id):
        return Image.open(Media.objects.get(id=media_id).file)

    def test_upload(self):
        response = self.upload()

        self.assertEqual(response.status_code, 201)
        self.assertEqual((response.data["width"], response.data["height"]), (60, 40))
        self.assertRegex(response.data["url"], r"^http://testserver/media/posts/\w{32}\.webp$")
        media = Media.objects.get(id=response.data["id"])
        self.assertEqual(media.owner, self.author)
        self.assertIsNone(media.post)

    def test_upload_needs_login(self):
        self.client.force_authenticate(None)
        self.assertEqual(self.upload().status_code, 401)

    def test_all_formats_become_webp(self):
        for options in (
            {"format": "JPEG"},
            {"format": "JPEG", "mode": "CMYK"},
            {"format": "PNG", "mode": "RGBA"},
            {"format": "PNG", "mode": "P"},
            {"format": "WEBP"},
        ):
            with self.subTest(**options):
                response = self.upload(make_photo(**options))
                self.assertEqual(response.status_code, 201)
                self.assertEqual(self.open_photo(response.data["id"]).format, "WEBP")

    def test_large_photo_is_shrunk(self):
        response = self.upload(make_photo(size=(4096, 1024)))

        self.assertEqual((response.data["width"], response.data["height"]), (2048, 512))

    def test_metadata_is_removed_and_photo_turned(self):
        exif = Image.Exif()
        exif[0x0112] = 6  # Orientation: turn a quarter
        exif.get_ifd(0x8825)[1] = "N"  # GPS
        photo = make_photo(exif=exif, xmp=b"<x>secret place</x>")
        self.assertTrue(Image.open(photo).getexif().get_ifd(0x8825))
        photo.seek(0)

        response = self.upload(photo)

        self.assertEqual((response.data["width"], response.data["height"]), (40, 60))
        stored = self.open_photo(response.data["id"])
        self.assertFalse(stored.getexif())
        self.assertNotIn("xmp", stored.info)

    def test_other_files_are_refused(self):
        damaged = make_photo(size=(500, 500)).read()[:900]
        for name, file in {
            "text": SimpleUploadedFile("photo.jpg", b"<script>alert(1)</script>"),
            "svg": SimpleUploadedFile("photo.png", b"<svg xmlns='http://www.w3.org/2000/svg'/>"),
            "gif": make_photo(format="GIF"),
            "damaged": SimpleUploadedFile("photo.jpg", damaged),
        }.items():
            with self.subTest(name):
                response = self.upload(file)
                self.assertEqual(response.status_code, 400)
                self.assertIn("file", response.data)
        self.assertFalse(Media.objects.exists())

    def test_size_limits(self):
        with mock.patch("backend.images.MAX_UPLOAD_BYTES", 100):
            self.assertEqual(self.upload().status_code, 400)
        with mock.patch("backend.images.MAX_PIXELS", 100):
            self.assertEqual(self.upload().status_code, 400)

    def test_post_with_photos(self):
        first, second = self.upload().data["id"], self.upload().data["id"]

        response = self.post({"id": second}, {"id": first})

        self.assertEqual(response.status_code, 201)
        self.assertEqual([photo["id"] for photo in response.data["media"]], [second, first])
        listed = self.client.get("/api/post").data["results"][0]["media"]
        self.assertEqual([photo["id"] for photo in listed], [second, first])

    def test_post_without_photos(self):
        response = self.client.post("/api/post", {"content": "<p>Hi</p>"}, format="json")

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["media"], [])

    def test_empty_post_is_refused(self):
        self.assertEqual(self.post().status_code, 400)

    def test_at_most_four_photos(self):
        photos = [{"id": self.upload().data["id"]} for _ in range(5)]

        self.assertEqual(self.post(*photos).status_code, 400)
        self.assertEqual(self.post(*photos[:4]).status_code, 201)

    def test_unavailable_photos_are_refused(self):
        used = self.upload().data["id"]
        self.post({"id": used})
        free = self.upload().data["id"]
        self.client.force_authenticate(self.other)
        someone_elses = self.upload().data["id"]
        self.client.force_authenticate(self.author)

        for name, media_id in {"used": used, "other": someone_elses, "missing": 9999}.items():
            with self.subTest(name):
                self.assertEqual(self.post({"id": free}, {"id": media_id}).status_code, 400)
        self.assertEqual(self.post({"id": free}, {"id": free}).status_code, 400)
        # Nothing was saved halfway
        self.assertEqual(Post.objects.count(), 1)
        self.assertIsNone(Media.objects.get(id=free).post)

    def test_feed_loads_photos_in_one_query(self):
        def count_media_queries():
            with CaptureQueriesContext(connection) as queries:
                self.client.get("/api/post")
            return sum('FROM "posts_media"' in query["sql"] for query in queries)

        for _ in range(3):
            self.post({"id": self.upload().data["id"]})
        self.assertEqual(count_media_queries(), 1)

    def test_delete_own_unposted_upload(self):
        media = Media.objects.get(id=self.upload().data["id"])

        self.client.force_authenticate(self.other)
        self.assertEqual(self.client.delete(f"/api/media/{media.id}").status_code, 404)
        self.client.force_authenticate(self.author)
        with self.captureOnCommitCallbacks(execute=True):
            self.assertEqual(self.client.delete(f"/api/media/{media.id}").status_code, 204)
        self.assertFalse(media.file.storage.exists(media.file.name))

        posted = self.upload().data["id"]
        self.post({"id": posted})
        self.assertEqual(self.client.delete(f"/api/media/{posted}").status_code, 404)

    def test_cleanup_only_deletes_old_unposted_uploads(self):
        old, posted, recent = (Media.objects.get(id=self.upload().data["id"]) for _ in range(3))
        self.post({"id": posted.id})
        Media.objects.exclude(id=recent.id).update(created_at=timezone.now() - timedelta(days=2))

        output = StringIO()
        with self.captureOnCommitCallbacks(execute=True):
            call_command("delete_unused_media", stdout=output)

        self.assertIn("Deleted 1 ", output.getvalue())
        self.assertEqual(set(Media.objects.all()), {posted, recent})
        self.assertFalse(old.file.storage.exists(old.file.name))
        self.assertTrue(posted.file.storage.exists(posted.file.name))


class FollowingFeedTests(APITestCase):
    url = "/api/post"

    def setUp(self):
        self.me, self.friend, self.stranger = (
            User.objects.create_user(username=name, password="pass")
            for name in ("me", "friend", "stranger")
        )
        self.me.following.add(self.friend)
        self.client.force_authenticate(self.me)

    def test_shows_followed_users_and_yourself_newest_first(self):
        first = Post.objects.create(user=self.friend, content="1")
        Post.objects.create(user=self.stranger, content="2")
        third = Post.objects.create(user=self.me, content="3")
        response = self.client.get(self.url, {"feed": "following"})
        self.assertEqual([post["id"] for post in response.data["results"]], [third.id, first.id])

    def test_unknown_feed(self):
        self.assertEqual(self.client.get(self.url, {"feed": "x"}).status_code, 400)
