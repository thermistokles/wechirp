from unittest.mock import patch

from rest_framework.test import APITestCase

from users.models import User

from .models import Company


def make_advertiser(name="fieldlens", company_type=Company.Type.SCIENCE):
    user = User.objects.create_user(
        name, f"{name}@example.com", "s3cret-pass", account_type=User.AccountType.ADVERTISER
    )
    Company.objects.create(user=user, name=name.title(), company_type=company_type)
    return user


class CompanyRegisterTests(APITestCase):
    url = "/api/company/register/"
    data = {
        "username": "fieldlens",
        "email": "hello@fieldlens.example",
        "password": "s3cret-pass",
        "company_name": "Fieldlens",
        "company_type": "science",
    }

    def register(self, **changes):
        return self.client.post(self.url, {**self.data, **changes}, format="json")

    def test_creates_an_advertiser_with_a_company(self):
        response = self.register()

        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(response.data, {"username": "fieldlens", "email": self.data["email"]})
        user = User.objects.get(username="fieldlens")
        self.assertTrue(user.is_advertiser)
        self.assertTrue(user.check_password("s3cret-pass"))
        self.assertEqual((user.company.name, user.company.company_type), ("Fieldlens", "science"))

    def test_login_says_the_account_type(self):
        self.register()
        credentials = {"username": "fieldlens", "password": "s3cret-pass"}
        response = self.client.post("/api/token/", credentials, format="json")
        self.assertEqual(response.data["user"]["account_type"], "advertiser")

    def test_checks_every_field(self):
        for changes in (
            {"company_name": " "},
            {"company_name": "x" * 101},
            {"company_type": "spaceships"},
            {"email": ""},
            {"password": "12345678901"},
        ):
            with self.subTest(changes):
                response = self.register(**changes)
                self.assertEqual(response.status_code, 400)
                self.assertEqual(list(response.data), list(changes))
        self.assertFalse(User.objects.exists())

    def test_no_account_without_its_company(self):
        with patch.object(Company.objects, "create", side_effect=RuntimeError):
            with self.assertRaises(RuntimeError):
                self.register()
        self.assertFalse(User.objects.exists())

    def test_cannot_become_an_admin(self):
        self.register(is_staff=True, is_superuser=True)
        user = User.objects.get()
        self.assertFalse(user.is_staff or user.is_superuser)


class CompanyTests(APITestCase):
    url = "/api/company/"

    def setUp(self):
        self.user = make_advertiser()
        self.client.force_authenticate(self.user)

    def test_get_own_company(self):
        make_advertiser("other")
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["name"], "Fieldlens")

    def test_change_it(self):
        response = self.client.patch(self.url, {"name": "Lens", "company_type": "nature"})
        self.assertEqual(response.status_code, 200, response.data)
        self.user.company.refresh_from_db()
        self.assertEqual(
            (self.user.company.name, self.user.company.company_type), ("Lens", "nature")
        )

    def test_advertiser_without_a_company(self):
        self.user.company.delete()
        self.assertEqual(self.client.get(self.url).status_code, 404)

    def test_only_for_advertisers(self):
        self.client.force_authenticate(User.objects.create_user("alice"))
        self.assertEqual(self.client.get(self.url).status_code, 403)
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get(self.url).status_code, 401)


class AdvertiserAccessTests(APITestCase):
    """What an advertiser account can and can't do in the rest of the app."""

    def setUp(self):
        self.advertiser = make_advertiser()
        self.member = User.objects.create_user("alice", "alice@example.com", "s3cret-pass")

    def test_cannot_use_the_member_routes(self):
        self.client.force_authenticate(self.advertiser)
        for path in (
            "users",
            f"user/{self.member.id}/",
            "post",
            "comment",
            "recommendations/posts",
            "recommendations/users",
        ):
            with self.subTest(path):
                self.assertEqual(self.client.get(f"/api/{path}").status_code, 403)
        self.assertEqual(self.client.post("/api/post", {"content": "Hi"}).status_code, 403)

    def test_can_manage_their_own_account(self):
        # Only checks that the picture route is open to them: no file was sent
        self.client.force_authenticate(self.advertiser)
        self.assertEqual(self.client.put("/api/user/me/avatar/").status_code, 400)

        response = self.client.get("/api/user/me/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["account_type"], "advertiser")
        response = self.client.post("/api/password/change/", {
            "current_password": "s3cret-pass", "new_password": "another-Pass-7"
        })
        self.assertEqual(response.status_code, 200, response.data)

    def test_members_do_not_see_them(self):
        self.client.force_authenticate(self.member)
        names = [user["username"] for user in self.client.get("/api/users").data]
        self.assertEqual(names, ["alice"])
        self.assertEqual(self.client.get(f"/api/user/{self.advertiser.id}/").status_code, 404)
        response = self.client.patch(
            "/api/users?action=follow", {"followee_id": self.advertiser.id}
        )
        self.assertEqual(response.status_code, 404)
        self.assertFalse(self.member.following.exists())

    def test_nobody_can_change_their_type(self):
        data = {"username": "bob", "password": "s3cret-pass", "account_type": "advertiser"}
        self.client.post("/api/register/", {**data, "is_staff": True}, format="json")
        bob = User.objects.get(username="bob")
        self.assertFalse(bob.is_advertiser or bob.is_staff)

        self.client.force_authenticate(bob)
        self.client.patch("/api/user/me/", {"account_type": "advertiser"}, format="json")
        bob.refresh_from_db()
        self.assertFalse(bob.is_advertiser)
