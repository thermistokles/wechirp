from rest_framework import status
from rest_framework.test import APITestCase

from users.models import User

from .models import Post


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
