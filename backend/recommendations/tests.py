from datetime import timedelta

from django.utils import timezone
from rest_framework.test import APITestCase

from posts.models import Comment, Post
from users.models import User


class UserRecommendationsTests(APITestCase):
    url = "/api/recommendations/users"

    def setUp(self):
        self.me = self.make_user("me")
        self.client.force_authenticate(self.me)

    def make_user(self, name, follows=(), **fields):
        user = User.objects.create_user(name, f"{name}@example.com", "password", **fields)
        user.following.add(*follows)
        return user

    def get(self, **params):
        response = self.client.get(self.url, params)
        self.assertEqual(response.status_code, 200, response.data)
        return response.data

    def names(self, **params):
        return [user["username"] for user in self.get(**params)]

    def reasons(self):
        return {user["username"]: user["reason"] for user in self.get()}

    def test_needs_login(self):
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get(self.url).status_code, 401)

    def test_leaves_out_yourself_followed_and_unavailable_users(self):
        gone = self.make_user("gone", deleted=True)
        inactive = self.make_user("inactive", is_active=False)
        self.make_user("stranger")
        friend = self.make_user("friend", follows=[self.me, gone, inactive])
        self.me.following.add(friend)
        self.assertEqual(self.names(), ["stranger"])

    def test_leaves_out_advertisers(self):
        # One found through a signal, and one that would fill the list
        advertiser = User.AccountType.ADVERTISER
        self.make_user("follows_me", follows=[self.me], account_type=advertiser)
        self.make_user("shop", account_type=advertiser)
        self.assertEqual(self.names(), [])

    def test_selective_connections_count_more(self):
        crowd = [self.make_user(f"crowd{i}") for i in range(20)]
        by_selective = self.make_user("by_selective")
        by_everyone = crowd[0]
        selective = self.make_user("selective", follows=[by_selective])
        everyone = self.make_user("everyone", follows=crowd)
        self.me.following.add(selective, everyone)

        names = self.names(limit=50)
        self.assertEqual(names[0], "by_selective")
        self.assertIn(by_everyone.username, names)

    def test_more_connections_rank_higher(self):
        one, two = self.make_user("one"), self.make_user("two")
        self.me.following.add(
            self.make_user("a", follows=[one, two]), self.make_user("b", follows=[two])
        )
        self.assertEqual(self.names(), ["two", "one"])
        self.assertEqual(
            self.reasons(), {"two": "Followed by b and 1 other", "one": "Followed by a"}
        )

    def test_followers_and_authors_you_interact_with(self):
        self.make_user("follower", follows=[self.me])
        liked, commented = self.make_user("liked"), self.make_user("commented")
        Post.objects.create(user=liked, content="Hi").likes.add(self.me)
        post = Post.objects.create(user=commented, content="Hi")
        Comment.objects.create(user=self.me, post=post, content="Hello")
        self.assertEqual(
            self.reasons(),
            {
                "follower": "Follows you",
                "liked": "You interacted with their posts",
                "commented": "You interacted with their posts",
            },
        )

    def test_recent_authors_rank_higher(self):
        quiet, active = self.make_user("quiet"), self.make_user("active")
        self.me.following.add(self.make_user("friend", follows=[quiet, active]))
        old = Post.objects.create(user=quiet, content="Old")
        Post.objects.filter(id=old.id).update(created_at=timezone.now() - timedelta(days=30))
        Post.objects.create(user=active, content="New")
        self.assertEqual(self.names(), ["active", "quiet"])

    def test_new_accounts_get_popular_users(self):
        self.make_user("unknown")
        popular = self.make_user("popular")
        self.make_user("fan", follows=[popular])
        self.assertEqual(self.names(limit=1), ["popular"])
        self.assertEqual(self.get()[0]["reason"], "Popular on WeChirp")

    def test_limit(self):
        for i in range(12):
            self.make_user(f"user{i}")
        self.assertEqual(len(self.get()), 10)
        self.assertEqual(len(self.get(limit=3)), 3)
        for limit in ("0", "51", "-1", "x", ""):
            self.assertEqual(self.client.get(self.url, {"limit": limit}).status_code, 400, limit)

    def test_does_not_show_emails(self):
        self.make_user("someone")
        self.assertEqual(
            set(self.get()[0]), {"id", "username", "avatar", "created_at", "reason"}
        )

    def test_number_of_queries_does_not_grow(self):
        def follow_more(prefix):
            candidates = [self.make_user(f"{prefix}{i}") for i in range(5)]
            self.me.following.add(self.make_user(f"{prefix}friend", follows=candidates))

        follow_more("a")
        with self.assertNumQueries(6):
            self.get(limit=5)
        follow_more("b")
        with self.assertNumQueries(6):
            self.get(limit=5)
