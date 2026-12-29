from datetime import timedelta
from unittest import mock

from django.core.cache import caches
from django.db import connection
from django.test import SimpleTestCase, override_settings
from django.test.utils import CaptureQueriesContext
from django.utils import timezone
from redis.exceptions import ConnectionError as RedisConnectionError
from rest_framework.test import APITestCase

from posts.models import Comment, Post
from users.models import User

from .feed import FRESH_FOR
from .posts import Candidate, get_affinity, get_score, spread_authors

NOW = timezone.now()
LOCAL_CACHES = {
    name: {"BACKEND": "django.core.cache.backends.locmem.LocMemCache", "LOCATION": name}
    for name in ("default", "feeds")
}


def candidate(id=1, author_id=1, hours=0, likes=0, commenters=0):
    return Candidate(id, author_id, NOW - timedelta(hours=hours), likes, commenters)


class ScoreTests(SimpleTestCase):
    def score(self, affinity=1, **fields):
        return get_score(candidate(**fields), affinity, NOW)

    def test_what_raises_the_score(self):
        self.assertGreater(self.score(likes=5), self.score())
        self.assertGreater(self.score(commenters=5), self.score(likes=5))
        self.assertGreater(self.score(hours=1), self.score(hours=5))
        self.assertGreater(get_affinity(True, 0), get_affinity(False, 0))
        self.assertGreater(get_affinity(False, 3), get_affinity(False, 0))

    def test_a_post_from_the_future_does_not_fail(self):
        self.assertEqual(self.score(hours=-5), self.score(hours=0))


class SpreadAuthorsTests(SimpleTestCase):
    def authors(self, authors):
        posts = [candidate(id=i, author_id=author) for i, author in enumerate(authors)]
        spread = spread_authors(posts)
        self.assertCountEqual(spread, posts)
        return [post.author_id for post in spread]

    def test_at_most_two_in_a_row(self):
        self.assertEqual(self.authors([1, 1, 1, 1, 2, 3]), [1, 1, 2, 1, 1, 3])
        self.assertEqual(self.authors([1, 2, 1, 2]), [1, 2, 1, 2])

    def test_keeps_posts_when_there_is_no_one_else(self):
        self.assertEqual(self.authors([1, 1, 1, 1]), [1, 1, 1, 1])
        self.assertEqual(self.authors([]), [])


@override_settings(CACHES=LOCAL_CACHES)
class ForYouTests(APITestCase):
    url = "/api/recommendations/posts"

    def setUp(self):
        caches["feeds"].clear()
        self.me = self.make_user("me")
        self.friend = self.make_user("friend")
        self.stranger = self.make_user("stranger")
        self.me.following.add(self.friend)
        self.client.force_authenticate(self.me)

    def make_user(self, name, **fields):
        return User.objects.create_user(name, f"{name}@example.com", "password", **fields)

    def make_post(self, user, hours=1, likes=()):
        post = Post.objects.create(user=user, content="Hi")
        Post.objects.filter(id=post.id).update(created_at=timezone.now() - timedelta(hours=hours))
        post.likes.add(*likes)
        return post

    def get(self, url=None):
        response = self.client.get(url or self.url)
        self.assertEqual(response.status_code, 200, response.data)
        return response.data

    def ids(self, url=None):
        return [post["id"] for post in self.get(url)["results"]]

    def test_needs_login(self):
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get(self.url).status_code, 401)

    def test_leaves_out_own_liked_and_unavailable_posts(self):
        self.make_post(self.me)
        self.make_post(self.friend, likes=[self.me])
        self.make_post(self.make_user("gone", deleted=True))
        self.make_post(self.make_user("inactive", is_active=False))
        deleted = self.make_post(self.friend)
        Post.objects.filter(id=deleted.id).update(deleted=True)
        shown = self.make_post(self.stranger)
        self.assertEqual(self.ids(), [shown.id])

    def test_followed_authors_and_popular_posts_rank_higher(self):
        plain = self.make_post(self.stranger)
        popular = self.make_post(self.make_user("other"), likes=[self.friend, self.stranger])
        followed = self.make_post(self.friend)
        self.assertEqual(self.ids(), [followed.id, popular.id, plain.id])

    def test_new_accounts_get_posts(self):
        self.client.force_authenticate(self.make_user("new"))
        old, new = self.make_post(self.stranger, hours=2000), self.make_post(self.stranger)
        self.assertEqual(self.ids(), [new.id, old.id])

    def test_has_what_the_app_shows(self):
        post = self.make_post(self.friend, likes=[self.stranger])
        for text in ("One", "Two"):
            Comment.objects.create(post=post, user=self.stranger, content=text)
        result = self.get()["results"][0]
        self.assertEqual(result["comment_count"], 2)
        self.assertEqual(result["likes"], [self.stranger.id])
        self.assertEqual(result["user"]["username"], "friend")

    def test_pages_do_not_change_while_scrolling(self):
        posts = [self.make_post(self.friend, hours=hour) for hour in range(1, 46)]
        first = self.get()
        # These would change the order, and what is left out
        posts[40].likes.add(self.stranger, self.friend)
        posts[30].likes.add(self.me)
        self.make_post(self.friend, hours=0)

        second = self.get(first["next"])
        third = self.get(second["next"])
        seen = [post["id"] for page in (first, second, third) for post in page["results"]]
        self.assertEqual(seen, [post.id for post in posts])
        self.assertIsNone(third["next"])

    def test_first_page_is_ranked_again_after_a_while(self):
        old = self.make_post(self.friend)
        self.assertEqual(self.ids(), [old.id])
        new = self.make_post(self.friend, hours=0)
        self.assertEqual(self.ids(), [old.id])
        with mock.patch("recommendations.feed.time.time", return_value=NOW.timestamp() + FRESH_FOR + 600):
            self.assertEqual(self.ids(), [new.id, old.id])

    def test_posts_deleted_since_are_left_out(self):
        gone, stays = self.make_post(self.friend), self.make_post(self.friend, hours=2)
        self.ids()
        Post.objects.filter(id=gone.id).update(deleted=True)
        self.assertEqual(self.ids(), [stays.id])

    def test_feeds_are_per_user(self):
        mine, theirs = self.make_post(self.me), self.make_post(self.stranger)
        self.assertEqual(self.ids(), [theirs.id])
        self.client.force_authenticate(self.stranger)
        self.assertEqual(self.ids(), [mine.id])

    def test_works_without_redis(self):
        posts = [self.make_post(self.friend, hours=hour) for hour in range(1, 26)]
        broken = mock.Mock(**{f"{name}.side_effect": RedisConnectionError for name in ("get", "set")})
        with mock.patch("recommendations.feed.caches", {"feeds": broken}):
            with self.assertLogs("recommendations.feed", "WARNING"):
                first = self.get()
                self.assertEqual(self.ids(first["next"]), [post.id for post in posts[20:]])

    def test_invalid_cursor(self):
        for cursor in ("x", "-1", "", "9" * 30):
            response = self.client.get(self.url, {"cursor": cursor})
            self.assertEqual(response.status_code, 400, cursor)
        self.assertEqual(self.ids(f"{self.url}?cursor=999"), [])

    def test_number_of_queries_does_not_grow(self):
        def count():
            caches["feeds"].clear()
            with CaptureQueriesContext(connection) as queries:
                self.get()
            return len(queries)

        self.make_post(self.friend, likes=[self.stranger])
        before = count()
        for index in range(5):
            author = self.make_user(f"author{index}")
            author.following.add(self.me)
            self.make_post(author, likes=[self.stranger, self.friend])
        self.assertEqual(count(), before)
