from rest_framework import status
from rest_framework.test import APITestCase

from .models import User


class RegisterViewTests(APITestCase):
    url = "/api/register/"
    data = {"username": "newuser", "email": "new@example.com", "password": "s3cret-pass"}

    def test_register_without_login(self):
        response = self.client.post(self.url, self.data, format="json")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        user = User.objects.get(username="newuser")
        self.assertTrue(user.check_password("s3cret-pass"))
        self.assertNotIn("password", response.data)

    def test_register_ignores_invalid_token(self):
        self.client.credentials(HTTP_AUTHORIZATION="Bearer not-a-valid-token")

        response = self.client.post(self.url, self.data, format="json")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

    def test_register_duplicate_username(self):
        User.objects.create_user(username="newuser", password="other-pass")

        response = self.client.post(self.url, self.data, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("username", response.data)

    def test_users_list_still_requires_login(self):
        response = self.client.get("/api/users")

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
