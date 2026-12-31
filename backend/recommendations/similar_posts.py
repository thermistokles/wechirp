"""Collaborative filtering: "people who liked this also liked".

Two posts are similar when the same people liked both. Nothing about their content is used.
Comparing all posts is too slow for a request, so a background job (tasks.py) does it every
hour and saves the most similar posts of each post in Redis. A new like counts at once for
the user who gave it, and at the next run for everyone else.
"""

import logging
import math
from collections import Counter, defaultdict

from django.core.cache import caches
from redis.exceptions import RedisError

from posts.models import Like

from .users import adamic_adar

logger = logging.getLogger(__name__)

# With 50, most of the gain was lost: see TODOs/recommendation-system.md
SIMILAR_PER_POST = 500
# Only someone's latest likes count: the work grows with the square of this
MAX_LIKES_PER_USER = 500
# Longer than the time between two runs, so a failed run doesn't empty the feeds
KEEP_FOR = 24 * 60 * 60
CHUNK_SIZE = 100


def compare_posts(likes):
    """{post id: {similar post id: similarity}} from the likes [(user id, post id), ...], oldest first.

    The similarity is between 0 and 1: the likers two posts share, divided by the geometric
    mean of how many each has (cosine similarity). Without that, popular posts would be similar
    to everything. People who like a lot count less, as in the Adamic-Adar index.
    """
    posts_by_user = defaultdict(list)
    for user_id, post_id in likes:
        posts_by_user[user_id].append(post_id)

    like_counts, shared = Counter(), defaultdict(Counter)
    for post_ids in posts_by_user.values():
        post_ids = post_ids[-MAX_LIKES_PER_USER:]
        weight = adamic_adar(len(post_ids))
        like_counts.update(post_ids)
        for post_id in post_ids:
            others = shared[post_id]
            for other_id in post_ids:
                others[other_id] += weight
            del others[post_id]

    similar = {}
    for post_id, others in shared.items():
        scores = {
            other_id: weight / math.sqrt(like_counts[post_id] * like_counts[other_id])
            for other_id, weight in others.items()
        }
        best = sorted(scores, key=lambda other_id: (-scores[other_id], -other_id))
        if best:
            similar[post_id] = {other_id: scores[other_id] for other_id in best[:SIMILAR_PER_POST]}
    return similar


def add_up(similar, liked):
    """{post id: how similar it is to the liked posts together}."""
    total = Counter()
    for post_id in sorted(liked):
        for other_id, similarity in similar.get(post_id, {}).items():
            total[other_id] += similarity
    return total


def update_similar_posts():
    """Compares all posts and saves the result. Returns for how many posts."""
    likes = (
        Like.objects.filter(
            post__deleted=False,
            post__user__deleted=False,
            post__user__is_active=True,
            user__deleted=False,
            user__is_active=True,
        )
        .order_by("id")
        .values_list("user_id", "post_id")
    )
    similar = [(get_key(post_id), others) for post_id, others in compare_posts(likes).items()]
    for start in range(0, len(similar), CHUNK_SIZE):
        caches["feeds"].set_many(dict(similar[start : start + CHUNK_SIZE]), KEEP_FOR)
    return len(similar)


def get_similarity(user):
    """{post id: how similar it is to what `user` liked}. Empty if nothing was saved yet."""
    liked = Like.objects.filter(user=user).order_by("-id").values_list("post_id", flat=True)
    keys = {get_key(post_id): post_id for post_id in liked[:MAX_LIKES_PER_USER]}
    try:
        saved = caches["feeds"].get_many(keys)
    except RedisError:
        # The feed works without it
        logger.warning("Could not read the similar posts", exc_info=True)
        return Counter()
    return add_up({keys[key]: others for key, others in saved.items()}, keys.values())


def get_key(post_id):
    return f"similar:{post_id}"
