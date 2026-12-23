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
