from io import StringIO
from unittest import mock

from django.core.cache import caches
from django.core.management import call_command
from django.test import SimpleTestCase, TestCase, override_settings
from redis.exceptions import ConnectionError as RedisConnectionError

from backend.testing import LOCAL_CACHES
from posts.models import Post
from users.models import User

from .posts import SIMILARITY_WEIGHT, get_taste, recommend_posts
from .similar_posts import add_up, compare_posts, get_similarity, update_similar_posts
from .tasks import update_similar_posts as task


class ComparePostsTests(SimpleTestCase):
    def test_posts_with_the_same_likers_are_similar(self):
        # 10 and 11 share two likers, 10 and 12 one; nobody liked 13 with another
        similar = compare_posts([(1, 10), (1, 11), (2, 10), (2, 11), (3, 10), (3, 12), (4, 13)])
        self.assertEqual(list(similar[10]), [11, 12])
        self.assertEqual(similar[10][11], similar[11][10])
        self.assertNotIn(10, similar[10])
        self.assertNotIn(13, similar)

    def test_popular_posts_are_not_similar_to_everything(self):
        likes = [(1, 10), (1, 11), (1, 12)] + [(user, 12) for user in range(2, 30)]
        similar = compare_posts(likes)
        self.assertGreater(similar[10][11], similar[10][12])

    def test_keeps_the_best_and_the_latest_likes(self):
        likes = [(1, post) for post in range(10)]
        with mock.patch("recommendations.similar_posts.SIMILAR_PER_POST", 3):
            self.assertEqual({len(others) for others in compare_posts(likes).values()}, {3})
        with mock.patch("recommendations.similar_posts.MAX_LIKES_PER_USER", 4):
            self.assertEqual(set(compare_posts(likes)), {6, 7, 8, 9})

    def test_adds_up_over_the_liked_posts(self):
        similar = {1: {5: 0.5, 6: 0.25}, 2: {5: 0.25}}
        self.assertEqual(add_up(similar, {1, 2, 3}), {5: 0.75, 6: 0.25})

    def test_taste(self):
        self.assertEqual(get_taste(0, 0.4), 1)
        self.assertEqual(get_taste(0.4, 0.4), 1 + SIMILARITY_WEIGHT)
        self.assertEqual(get_taste(0, 0), 1)


@override_settings(CACHES=LOCAL_CACHES)
class SimilarPostsTests(TestCase):
    def setUp(self):
        caches["feeds"].clear()
        self.me, self.twin, self.other, author = (
            User.objects.create_user(name, f"{name}@example.com")
            for name in ("me", "twin", "other", "author")
        )
        self.liked, self.match, self.plain = (
            Post.objects.create(user=author, content=text) for text in ("liked", "match", "plain")
        )
        self.liked.likes.add(self.me, self.twin)
        self.match.likes.add(self.twin)
        self.plain.likes.add(self.other)

    def test_boosts_what_people_with_the_same_likes_liked(self):
        # Without the comparison, the newest of two equally popular posts is first
        self.assertEqual(recommend_posts(self.me), [self.plain.id, self.match.id])
        update_similar_posts()
        self.assertEqual(recommend_posts(self.me), [self.match.id, self.plain.id])

    def test_is_a_source_of_candidates(self):
        update_similar_posts()
        with mock.patch("recommendations.posts.PER_SOURCE", 1):
            # The newest and most popular are both `plain`
            self.assertEqual(recommend_posts(self.me), [self.match.id, self.plain.id])

    def test_deleted_posts_do_not_count(self):
        Post.objects.filter(id=self.liked.id).update(deleted=True)
        update_similar_posts()
        self.assertEqual(get_similarity(self.me), {})

    def test_works_without_redis(self):
        broken = mock.Mock(**{"get_many.side_effect": RedisConnectionError})
        with mock.patch("recommendations.similar_posts.caches", {"feeds": broken}):
            with self.assertLogs("recommendations.similar_posts", "WARNING"):
                self.assertEqual(recommend_posts(self.me), [self.plain.id, self.match.id])

    def test_task_and_command(self):
        task()
        self.assertEqual(set(get_similarity(self.me)), {self.match.id})
        output = StringIO()
        call_command("update_similar_posts", stdout=output)
        self.assertIn("2 posts", output.getvalue())
