import re

from django.conf import settings
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core import mail
from django.core.cache import cache
from django.test import override_settings
from rest_framework import status
from rest_framework.test import APITestCase

from backend.testing import TemporaryMediaMixin, make_photo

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

    def test_register_rejects_weak_password(self):
        for weak in ["short1", "12345678901", "password", "newuser123"]:
            with self.subTest(password=weak):
                response = self.client.post(self.url, {**self.data, "password": weak}, format="json")
                self.assertEqual(response.status_code, 400)
                self.assertIn("password", response.data)
        self.assertFalse(User.objects.filter(username="newuser").exists())

    def test_users_list_still_requires_login(self):
        response = self.client.get("/api/users")

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)


class PasswordResetTests(APITestCase):
    request_url = "/api/password-reset/"
    confirm_url = "/api/password-reset/confirm/"
    new_password = "a-new-Strong-pass-42"

    def setUp(self):
        # The throttle counts requests in the cache: start every test from zero
        cache.clear()
        self.user = User.objects.create_user(
            username="alice", email="alice@example.com", password="old-password-1"
        )

    def request_reset(self, email="alice@example.com"):
        return self.client.post(self.request_url, {"email": email}, format="json")

    def link_parts(self):
        """uid and token from the link in the last email sent."""
        link = re.search(r"/reset-password/(\S+)/(\S+)", mail.outbox[-1].body)
        return link.group(1), link.group(2)

    def confirm(self, uid, token, password=None):
        data = {"uid": uid, "token": token, "new_password": password or self.new_password}
        return self.client.post(self.confirm_url, data, format="json")

    def test_request_sends_email_with_frontend_link(self):
        response = self.request_reset("ALICE@example.com")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(mail.outbox), 1)
        self.assertEqual(mail.outbox[0].to, ["alice@example.com"])
        self.assertIn(f"{settings.FRONTEND_URL}/reset-password/", mail.outbox[0].body)

    def test_unknown_email_gets_same_answer_and_no_email(self):
        known = self.request_reset()
        unknown = self.request_reset("nobody@example.com")

        self.assertEqual(unknown.status_code, status.HTTP_200_OK)
        self.assertEqual(unknown.data, known.data)
        self.assertEqual(len(mail.outbox), 1)

    def test_deleted_user_gets_no_email(self):
        self.user.deleted = True
        self.user.save()

        self.request_reset()

        self.assertEqual(len(mail.outbox), 0)

    def test_invalid_email(self):
        response = self.request_reset("not-an-email")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("email", response.data)

    def test_confirm_sets_new_password(self):
        self.request_reset()
        uid, token = self.link_parts()

        response = self.confirm(uid, token)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password(self.new_password))
        # Logging in with the new password works
        login = self.client.post(
            "/api/token/", {"username": "alice", "password": self.new_password}, format="json"
        )
        self.assertEqual(login.status_code, status.HTTP_200_OK)

    def test_link_works_only_once(self):
        self.request_reset()
        uid, token = self.link_parts()
        self.confirm(uid, token)

        response = self.confirm(uid, token, "another-Strong-pass-43")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("token", response.data)

    def test_bad_token(self):
        self.request_reset()
        uid, _ = self.link_parts()

        response = self.confirm(uid, "bad-token")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("token", response.data)
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password("old-password-1"))

    def test_bad_uid(self):
        response = self.confirm("not-base64!", "token")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("token", response.data)

    def test_expired_link(self):
        self.request_reset()
        uid, token = self.link_parts()

        with override_settings(PASSWORD_RESET_TIMEOUT=-1):
            response = self.confirm(uid, token)

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("token", response.data)

    def test_weak_password_rejected(self):
        self.request_reset()
        uid, token = self.link_parts()

        response = self.confirm(uid, token, "123")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("new_password", response.data)

    def test_request_is_rate_limited(self):
        for _ in range(5):
            self.assertEqual(self.request_reset().status_code, status.HTTP_200_OK)

        self.assertEqual(self.request_reset().status_code, status.HTTP_429_TOO_MANY_REQUESTS)


class UserDetailTests(APITestCase):
    def setUp(self):
        self.alice = User.objects.create_user(
            username="alice", email="alice@example.com", password="pass", bio="Hi there"
        )
        self.bob = User.objects.create_user(username="bob", password="pass")
        self.carol = User.objects.create_user(username="carol", password="pass")
        self.bob.following.add(self.alice)
        self.carol.following.add(self.alice)
        self.alice.following.add(self.bob)
        self.alice.posts.create(content="<p>one</p>")
        self.alice.posts.create(content="<p>two</p>")
        self.alice.posts.create(content="<p>gone</p>", deleted=True)
        self.client.force_authenticate(self.bob)

    def test_profile_with_counts(self):
        response = self.client.get(f"/api/user/{self.alice.id}/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["username"], "alice")
        self.assertEqual(response.data["bio"], "Hi there")
        self.assertEqual(response.data["followers_count"], 2)
        self.assertEqual(response.data["following_count"], 1)
        self.assertEqual(response.data["posts_count"], 2)
        self.assertNotIn("email", response.data)

    def test_deleted_user_not_found(self):
        self.alice.deleted = True
        self.alice.save()

        self.assertEqual(self.client.get(f"/api/user/{self.alice.id}/").status_code, 404)

    def test_unknown_user_not_found(self):
        self.assertEqual(self.client.get("/api/user/99999/").status_code, 404)

    def test_requires_login(self):
        self.client.force_authenticate(None)

        self.assertEqual(self.client.get(f"/api/user/{self.alice.id}/").status_code, 401)


class CurrentUserTests(APITestCase):
    url = "/api/user/me/"

    def setUp(self):
        self.user = User.objects.create_user(
            username="alice", email="alice@example.com", password="pass", bio="Old bio"
        )
        User.objects.create_user(username="bob", email="bob@example.com", password="pass")
        self.client.force_authenticate(self.user)

    def test_get_own_account(self):
        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["email"], "alice@example.com")
        self.assertEqual(response.data["bio"], "Old bio")

    def test_update_bio_and_email(self):
        response = self.client.patch(
            self.url, {"bio": "New bio", "email": "alice@new.example.com"}, format="json"
        )

        self.assertEqual(response.status_code, 200)
        self.user.refresh_from_db()
        self.assertEqual(self.user.bio, "New bio")
        self.assertEqual(self.user.email, "alice@new.example.com")

    def test_username_is_read_only(self):
        self.client.patch(self.url, {"username": "mallory"}, format="json")

        self.user.refresh_from_db()
        self.assertEqual(self.user.username, "alice")

    def test_bio_too_long(self):
        response = self.client.patch(self.url, {"bio": "x" * 161}, format="json")

        self.assertEqual(response.status_code, 400)
        self.assertIn("bio", response.data)

    def test_bio_limit_counts_text_not_html(self):
        # 160 characters: "&amp;" is one, and so is the line break
        text = "x" * 157
        bio = f'<p><strong>{text}</strong></p><p>&amp;<a href="https://example.com">y</a></p>'
        response = self.client.patch(self.url, {"bio": bio}, format="json")

        self.assertEqual(response.status_code, 200)
        self.user.refresh_from_db()
        self.assertEqual(self.user.bio, bio)

        too_long = bio.replace("y</a>", "yz</a>")
        response = self.client.patch(self.url, {"bio": too_long}, format="json")
        self.assertEqual(response.status_code, 400)

    def test_bio_with_too_much_markup(self):
        bio = f'<p><a href="https://example.com/{"x" * 5000}">link</a></p>'
        response = self.client.patch(self.url, {"bio": bio}, format="json")

        self.assertEqual(response.status_code, 400)
        self.assertIn("bio", response.data)

    def test_email_used_by_another_account(self):
        response = self.client.patch(self.url, {"email": "BOB@example.com"}, format="json")

        self.assertEqual(response.status_code, 400)
        self.assertIn("email", response.data)

    def test_keeping_own_email_is_fine(self):
        response = self.client.patch(self.url, {"email": "alice@example.com"}, format="json")

        self.assertEqual(response.status_code, 200)

    def test_put_not_allowed(self):
        response = self.client.put(self.url, {"email": "a@b.co", "bio": ""}, format="json")

        self.assertEqual(response.status_code, 405)


class PasswordChangeTests(APITestCase):
    url = "/api/password/change/"

    def setUp(self):
        self.user = User.objects.create_user(username="alice", password="old-Pass-123")
        self.client.force_authenticate(self.user)

    def test_change_password(self):
        response = self.client.post(
            self.url,
            {"current_password": "old-Pass-123", "new_password": "a-new-Strong-pass-42"},
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password("a-new-Strong-pass-42"))

    def test_wrong_current_password(self):
        response = self.client.post(
            self.url,
            {"current_password": "nope", "new_password": "a-new-Strong-pass-42"},
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn("current_password", response.data)
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password("old-Pass-123"))

    def test_weak_new_password(self):
        response = self.client.post(
            self.url, {"current_password": "old-Pass-123", "new_password": "123"}, format="json"
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn("new_password", response.data)

    def test_requires_login(self):
        self.client.force_authenticate(None)

        response = self.client.post(self.url, {}, format="json")

        self.assertEqual(response.status_code, 401)


class AvatarTests(TemporaryMediaMixin, APITestCase):
    url = "/api/user/me/avatar/"

    def setUp(self):
        super().setUp()
        self.user = User.objects.create_user(username="alice", password="pass")
        self.client.force_authenticate(self.user)

    def put(self, photo=None):
        with self.captureOnCommitCallbacks(execute=True):
            return self.client.put(self.url, {"file": photo or make_photo()})

    def test_set_avatar(self):
        response = self.put(make_photo(size=(900, 600)))

        self.assertEqual(response.status_code, 200)
        self.assertRegex(response.data["avatar"], r"^http://testserver/media/avatars/\w{32}\.webp$")
        self.user.refresh_from_db()
        self.assertEqual((self.user.avatar.width, self.user.avatar.height), (400, 400))

    def test_avatar_is_shown_everywhere(self):
        avatar = self.put().data["avatar"]
        self.client.post("/api/post", {"content": "<p>Hi</p>"}, format="json")

        self.assertEqual(self.client.get("/api/users").data[0]["avatar"], avatar)
        self.assertEqual(self.client.get(f"/api/user/{self.user.id}/").data["avatar"], avatar)
        self.assertEqual(self.client.get("/api/user/me/").data["avatar"], avatar)
        post = self.client.get("/api/post").data["results"][0]
        self.assertEqual(post["user"]["avatar"], avatar)
        login = self.client.post("/api/token/", {"username": "alice", "password": "pass"})
        self.assertEqual(login.data["user"]["avatar"], avatar)

    def test_new_avatar_replaces_the_old_file(self):
        self.put()
        self.user.refresh_from_db()
        storage, old_name = self.user.avatar.storage, self.user.avatar.name

        self.put()

        self.user.refresh_from_db()
        self.assertFalse(storage.exists(old_name))
        self.assertTrue(storage.exists(self.user.avatar.name))

    def test_remove_avatar(self):
        self.put()
        self.user.refresh_from_db()
        storage, name = self.user.avatar.storage, self.user.avatar.name

        with self.captureOnCommitCallbacks(execute=True):
            response = self.client.delete(self.url)

        self.assertEqual(response.status_code, 200)
        self.assertIsNone(response.data["avatar"])
        self.assertFalse(storage.exists(name))

    def test_not_a_photo(self):
        response = self.put(SimpleUploadedFile("photo.jpg", b"not a photo"))

        self.assertEqual(response.status_code, 400)
        self.assertIn("file", response.data)

    def test_other_routes_do_not_change_it(self):
        self.client.patch("/api/user/me/", {"avatar": make_photo()})

        self.user.refresh_from_db()
        self.assertFalse(self.user.avatar)
