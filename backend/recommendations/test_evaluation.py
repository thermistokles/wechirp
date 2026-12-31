import random
from datetime import timedelta
from io import StringIO

from django.core.management import CommandError, call_command
from django.test import SimpleTestCase, TestCase, override_settings
from django.utils import timezone

from posts.models import Comment, Post
from users.models import Follow, User

from backend.testing import LOCAL_CACHES

from .evaluation import (
    get_cutoff,
    get_post_methods,
    get_user_methods,
    load_data,
    measure,
    split_by_time,
    split_randomly,
    summarize,
)
from .posts import recommend_posts
from .similar_posts import update_similar_posts
from .users import recommend_users

NOW = timezone.now()


def at(day):
    return NOW + timedelta(days=day)


class SplitTests(SimpleTestCase):
    def test_random_split_hides_a_share_per_user(self):
        rows = [(1, item, None) for item in range(10)] + [(2, item, None) for item in range(4)]
        visible, hidden = split_randomly(rows, 0.2, random.Random(1))

        self.assertEqual({user: len(items) for user, items in hidden.items()}, {1: 2})
        self.assertEqual(len(visible), 12)
        self.assertFalse({(1, item) for item in hidden[1]} & {row[:2] for row in visible})

    def test_time_split_hides_the_latest(self):
        rows = [(1, item, at(item)) for item in range(10)] + [(1, 99, None)]
        cutoff = get_cutoff(rows, 0.2)
        self.assertEqual(cutoff, at(8))

        visible, hidden = split_by_time(rows, cutoff, existing={8})
        self.assertEqual(hidden, {1: {8}})  # 9 didn't exist yet
        self.assertEqual([row[1] for row in visible], [0, 1, 2, 3, 4, 5, 6, 7, 99])

    def test_time_split_needs_times(self):
        with self.assertRaises(ValueError):
            get_cutoff([(1, 2, None)], 0.2)


class MeasureTests(SimpleTestCase):
    def test_precision_recall_and_hits(self):
        recommended = {1: [10, 11, 12, 13], 2: [20]}
        hidden = {1: {10, 12, 99}, 2: {21}}
        results = measure(lambda user, k: recommended[user], hidden, k=4)
        self.assertEqual(results, {1: (2 / 4, 2 / 3, 1.0), 2: (0.0, 0.0, 0.0)})

    def test_only_the_first_k_count(self):
        self.assertEqual(measure(lambda user, k: [1, 2, 3], {1: {3}}, k=2), {1: (0.0, 0.0, 0.0)})

    def test_summary_averages_each_user_first(self):
        # User 1 was in two runs, but counts as much as user 2
        summary = summarize([{1: (1.0,), 2: (0.0,)}, {1: (1.0,)}])
        self.assertEqual(summary[0][0], 0.5)


class MethodTests(TestCase):
    def setUp(self):
        rng = random.Random(3)
        self.users = [
            User.objects.create_user(f"user{i}", f"user{i}@example.com") for i in range(20)
        ]
        self.posts = [Post.objects.create(user=user, content="Hi") for user in self.users[:15]]
        for user in self.users:
            others = [other for other in self.users if other != user]
            user.following.add(*rng.sample(others, 6))
            for post in rng.sample(self.posts, 5):
                post.likes.add(user)
            Comment.objects.create(user=user, post=rng.choice(self.posts), content="Hello")
        Post.objects.filter(id=self.posts[0].id).update(created_at=NOW - timedelta(days=60))

    def test_full_mix_is_what_the_app_recommends(self):
        data = load_data()
        methods = get_user_methods(data, data.follows, timezone.now(), random.Random(1))
        for user in self.users:
            self.assertEqual(
                methods["full mix (the app)"](user.id, 13),
                [found.id for found in recommend_users(user, 13)],
            )

    @override_settings(CACHES=LOCAL_CACHES)
    def test_for_you_is_what_the_app_recommends(self):
        update_similar_posts()
        data = load_data()
        now = timezone.now()
        methods = get_post_methods(data, data.likes, now, random.Random(1))
        for user in self.users:
            self.assertEqual(
                methods["for you (the app)"](user.id, 50), recommend_posts(user), user
            )

    def test_methods_never_recommend_what_is_known(self):
        data, rng, now = load_data(), random.Random(1), timezone.now()
        for user in self.users:
            known = {user.id, *user.following.values_list("id", flat=True)}
            for name, method in get_user_methods(data, data.follows, now, rng).items():
                self.assertFalse(known & set(method(user.id, 20)), name)
            known = {
                *user.liked_posts.values_list("id", flat=True),
                *user.posts.values_list("id", flat=True),
            }
            for name, method in get_post_methods(data, data.likes, now, rng).items():
                self.assertFalse(known & set(method(user.id, 20)), name)

    def test_command(self):
        for split in ("random", "time"):
            output = StringIO()
            call_command("evaluate_recommendations", split=split, repeats=1, stdout=output)
            self.assertIn("full mix (the app)", output.getvalue())
            self.assertIn("most liked", output.getvalue())

    def test_command_without_times(self):
        Follow.objects.update(created_at=None)
        with self.assertRaises(CommandError):
            call_command("evaluate_recommendations", split="time", stdout=StringIO())
