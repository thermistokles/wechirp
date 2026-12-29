"""Offline evaluation: hide some follows or likes, and check whether they get recommended.

Everything is worked out in memory from one read of the database, and nothing is written.

A method is a function (user id, k) -> the ids it recommends, best first. The "full mix"
uses the same scoring as the app (users.py), on the follows that aren't hidden.

Two ways to choose what to hide:

- random: a share of each user's follows or likes.
- time: everything after a moment (the cutoff). Methods only see what happened before it,
  like in real use. Only users and posts that existed at that moment count.
"""

import math
import random
from collections import Counter, defaultdict
from dataclasses import dataclass

from django.utils import timezone

from posts.models import Comment, Like, Post
from users.models import Follow, User

from .posts import PER_SOURCE, POPULAR_PERIOD, Candidate, get_most_similar, rank
from .similar_posts import add_up, compare_posts
from .users import ACTIVE_PERIOD, ACTIVE_WEIGHT, get_points, weigh_connections

# With fewer follows or likes than this, a user isn't tested with a random split
MIN_ITEMS = 5


@dataclass
class Data:
    """What the evaluation needs from the database. Each follow and like: (user, item, time)."""

    users: dict  # id: joined
    posts: dict  # id: (author, created)
    follows: list
    likes: list
    comments: list


def load_data():
    users = dict(
        User.objects.filter(deleted=False, is_active=True).values_list("id", "created_at")
    )
    posts = {
        post_id: (author, created)
        for post_id, author, created in Post.objects.filter(
            deleted=False, user__in=users
        ).values_list("id", "user_id", "created_at")
    }
    follows = Follow.objects.order_by("id").values_list("from_user_id", "to_user_id", "created_at")
    likes = Like.objects.order_by("id").values_list("user_id", "post_id", "created_at")
    comments = Comment.objects.order_by("id").values_list("user_id", "post_id", "created_at")
    return Data(
        users=users,
        posts=posts,
        follows=[row for row in follows if row[0] in users and row[1] in users],
        likes=[row for row in likes if row[0] in users and row[1] in posts],
        comments=[row for row in comments if row[0] in users and row[1] in posts],
    )


# Choosing what to hide


def split_randomly(rows, share, rng):
    """(the rows that stay, {user id: hidden item ids})."""
    by_user = defaultdict(list)
    for row in rows:
        by_user[row[0]].append(row)

    visible, hidden = [], {}
    for user_id, own in by_user.items():
        count = round(len(own) * share) if len(own) >= MIN_ITEMS else 0
        chosen = set(rng.sample(range(len(own)), count))
        visible += [row for index, row in enumerate(own) if index not in chosen]
        if chosen:
            hidden[user_id] = {own[index][1] for index in chosen}
    return visible, hidden


def get_cutoff(rows, share):
    """The moment after which `share` of the rows happened."""
    times = sorted(time for _, _, time in rows if time is not None)
    if not times:
        raise ValueError("None of these have a time.")
    return times[min(int(len(times) * (1 - share)), len(times) - 1)]


def before(rows, cutoff):
    # Without a time, it's from before times were recorded
    return [row for row in rows if row[2] is None or row[2] < cutoff]


def split_by_time(rows, cutoff, existing):
    """Like split_randomly; hides what happened from the cutoff on, with `existing` items."""
    hidden = defaultdict(set)
    for user_id, item_id, time in rows:
        if time is not None and time >= cutoff and item_id in existing:
            hidden[user_id].add(item_id)
    return before(rows, cutoff), dict(hidden)


# Measuring


def measure(method, hidden, k):
    """{user id: (precision, recall, hit)} for the first k recommendations.

    precision: the share of the k places with a hidden item (a short list has misses).
    recall: the share of the hidden items that were recommended.
    hit: 1 if there was at least one.
    """
    results = {}
    for user_id, items in hidden.items():
        found = len(set(method(user_id, k)[:k]) & items)
        results[user_id] = (found / k, found / len(items), float(found > 0))
    return results


def summarize(runs):
    """[(mean, margin), ...] for each measure. The margin is a 95% interval over users.

    runs: results of `measure`. A user's runs are averaged first: they aren't independent.
    """
    by_user = defaultdict(list)
    for run in runs:
        for user_id, values in run.items():
            by_user[user_id].append(values)
    users = [[sum(column) / len(column) for column in zip(*rows)] for rows in by_user.values()]

    summary = []
    for column in zip(*users):
        mean = sum(column) / len(column)
        variance = sum((value - mean) ** 2 for value in column) / max(len(column) - 1, 1)
        summary.append((mean, 1.96 * math.sqrt(variance / len(column))))
    return summary


def perfect(hidden):
    """Recommends exactly the hidden items: the best result that is possible."""
    return lambda user_id, k: sorted(hidden[user_id])[:k]


def take(ranking, excluded, k):
    """The first k of a ranking that aren't excluded."""
    chosen = []
    for item in ranking:
        if len(chosen) == k:
            break
        if item not in excluded:
            chosen.append(item)
    return chosen


def ranked_by(scores, ids):
    """The ids with the highest score first; the lowest id breaks ties."""
    return sorted(ids, key=lambda item: (-scores[item], item))


# Methods for users


def get_user_methods(data, follows, now, rng):
    """follows: the visible ones. now: the moment to recommend at."""
    users = sorted(user_id for user_id, joined in data.users.items() if joined <= now)
    known = set(users)
    following, followers = defaultdict(set), defaultdict(set)
    for from_id, to_id, _ in follows:
        following[from_id].add(to_id)
        followers[to_id].add(from_id)

    # Posts liked plus posts commented on, per author
    interactions = defaultdict(Counter)
    for rows in (data.likes, data.comments):
        for user_id, post_id in {row[:2] for row in before(rows, now)}:
            interactions[user_id][data.posts[post_id][0]] += 1

    active = {
        author for author, created in data.posts.values() if now - ACTIVE_PERIOD <= created <= now
    }
    follower_counts = Counter({user_id: len(ids) for user_id, ids in followers.items()})
    popular = ranked_by(follower_counts, users)
    # What the app adds when it has too few recommendations
    fallback = sorted(popular, key=lambda user_id: user_id not in active)

    def randomly(user_id, k):
        return take(rng.sample(users, len(users)), following[user_id] | {user_id}, k)

    def most_followed(user_id, k):
        return take(popular, following[user_id] | {user_id}, k)

    def by_signals(*signals, with_activity=False, **options):
        def recommend(user_id, k):
            excluded = following[user_id] | {user_id}
            connections = weigh_connections(
                [
                    (connection, to_id)
                    for connection in following[user_id]
                    for to_id in following[connection]
                ],
                **options,
            )
            own = interactions[user_id]
            candidates = (connections.keys() | followers[user_id] | own.keys()) - excluded
            scores = {}
            for candidate in candidates & known:
                points = get_points(
                    connections.get(candidate, []),
                    candidate in followers[user_id],
                    own[candidate],
                )
                score = sum(points[signal] for signal in signals)
                if score:
                    scores[candidate] = score + ACTIVE_WEIGHT * (
                        with_activity and candidate in active
                    )
            results = ranked_by(scores, scores)[:k]
            if with_activity:
                results += take(fallback, excluded | set(results), k - len(results))
            return results

        return recommend

    return {
        "random": randomly,
        "most followed": most_followed,
        "follows you": by_signals("follows_you"),
        "interactions": by_signals("interactions"),
        "connections: just count": by_signals("connections", weight=lambda count: 1),
        "connections: 1/ln(1+n)": by_signals(
            "connections", weight=lambda count: 1 / math.log(1 + count)
        ),
        "connections: 1/ln(2+n)": by_signals("connections"),
        "mix without interactions": by_signals("connections", "follows_you", with_activity=True),
        "full mix (the app)": by_signals(
            "connections", "follows_you", "interactions", with_activity=True
        ),
    }


# Methods for posts


def get_post_methods(data, likes, now, rng):
    posts = sorted(post_id for post_id, (_, created) in data.posts.items() if created <= now)
    newest = sorted(posts, key=lambda post_id: (data.posts[post_id][1], post_id), reverse=True)
    popular = ranked_by(Counter(post_id for _, post_id, _ in likes), posts)

    seen, following = defaultdict(set), defaultdict(set)
    for user_id, post_id, _ in likes:
        seen[user_id].add(post_id)
    for from_id, to_id, _ in before(data.follows, now):
        following[from_id].add(to_id)
    # Nobody is recommended their own posts
    for post_id in posts:
        seen[data.posts[post_id][0]].add(post_id)

    likers, commenters = defaultdict(set), defaultdict(set)
    interactions = defaultdict(Counter)
    for rows, people in ((likes, likers), (before(data.comments, now), commenters)):
        for user_id, post_id in {row[:2] for row in rows}:
            people[post_id].add(user_id)
            interactions[user_id][data.posts[post_id][0]] += 1
    recently_popular = sorted(
        (post_id for post_id in posts if data.posts[post_id][1] >= now - POPULAR_PERIOD),
        key=lambda post_id: (-len(likers[post_id]), -post_id),
    )

    similar = compare_posts([row[:2] for row in likes])
    liked = defaultdict(set)
    for user_id, post_id, _ in likes:
        liked[user_id].add(post_id)
    known = set(posts)

    def get_similar(user_id):
        similarity = add_up(similar, liked[user_id])
        return similarity, similarity.keys() & known - seen[user_id]

    def similar_likes(user_id, k):
        similarity, ids = get_similar(user_id)
        return get_most_similar(similarity, ids)[:k]

    def for_you(user_id, k, with_similar=True):
        # The same sources as get_candidate_ids
        followed = following[user_id]
        similarity, similar_ids = get_similar(user_id) if with_similar else (Counter(), ())
        sources = [
            (post_id for post_id in newest if data.posts[post_id][0] in followed),
            (post_id for post_id in newest if likers[post_id] & followed),
            recently_popular,
            newest,
        ]
        ids = {post_id for source in sources for post_id in take(source, seen[user_id], PER_SOURCE)}
        ids.update(get_most_similar(similarity, similar_ids))
        candidates = [
            Candidate(post_id, *data.posts[post_id], len(likers[post_id]), len(commenters[post_id]))
            for post_id in ids
        ]
        return rank(candidates, followed, interactions[user_id], similarity, now)[:k]

    def from_ranking(ranking, followed_only=False):
        def recommend(user_id, k):
            items = ranking
            if followed_only:
                items = (post for post in items if data.posts[post][0] in following[user_id])
            return take(items, seen[user_id], k)

        return recommend

    return {
        "random": lambda user_id, k: take(rng.sample(posts, len(posts)), seen[user_id], k),
        "newest": from_ranking(newest),
        "most liked": from_ranking(popular),
        "newest, followed authors": from_ranking(newest, followed_only=True),
        "most liked, followed authors": from_ranking(popular, followed_only=True),
        "similar likes": similar_likes,
        "for you, no similar likes": lambda user_id, k: for_you(user_id, k, with_similar=False),
        "for you (the app)": for_you,
    }


def evaluate(data, target, split="random", k=10, share=0.2, repeats=3, seed=1):
    """{method: summary} for target "users" (follows) or "posts" (likes), and the users tested."""
    rows, get_methods, created = {
        "users": (data.follows, get_user_methods, data.users),
        "posts": (
            data.likes,
            get_post_methods,
            {post_id: created for post_id, (_, created) in data.posts.items()},
        ),
    }[target]

    runs, tested = defaultdict(list), set()
    # A time split is always the same, so repeating it adds nothing
    for repeat in range(repeats if split == "random" else 1):
        rng = random.Random(seed + repeat)
        if split == "random":
            now = timezone.now()
            visible, hidden = split_randomly(rows, share, rng)
        else:
            now = get_cutoff(rows, share)
            existing = {item for item, time in created.items() if time <= now}
            visible, hidden = split_by_time(rows, now, existing)

        tested |= hidden.keys()
        methods = {**get_methods(data, visible, now, rng), "best possible": perfect(hidden)}
        for name, method in methods.items():
            runs[name].append(measure(method, hidden, k))
    return {name: summarize(results) for name, results in runs.items()}, len(tested)
