"""The "For you" feed.

1. Candidates: a few hundred posts from several sources (see get_candidate_ids).
2. Score: (1 + ln(1 + likes + 2 x commenters)) / (age in hours + 2) x affinity. The first part
   is popularity that fades with time, like the Hacker News ranking. The logarithm keeps one
   very popular post from winning everywhere. Affinity is how close the user is to the author,
   and makes it personal.
3. Order: best first, without long runs of one author.

feed.py saves the result, so scrolling isn't disturbed by scores that change meanwhile.
"""

import math
from datetime import timedelta
from typing import NamedTuple

from django.db.models import Count
from django.utils import timezone

from posts.models import Comment, Like, Post
from users.models import Follow

from .users import get_interactions

# Chosen with `python manage.py evaluate_recommendations --split time`: see the results in
# TODOs/recommendation-system.md, and measure again after a change
COMMENTER_WEIGHT = 2
GRAVITY = 1  # Higher: older posts sink faster
FOLLOWED_AFFINITY = 5  # Strangers have 1
INTERACTION_AFFINITY = 2

PER_SOURCE = 200
POPULAR_PERIOD = timedelta(days=14)
MAX_IN_A_ROW = 2


class Candidate(NamedTuple):
    id: int
    author_id: int
    created_at: object
    likes: int
    commenters: int


def recommend_posts(user):
    """The ids of the posts for `user`, best first."""
    now = timezone.now()
    following = set(Follow.objects.filter(from_user=user).values_list("to_user_id", flat=True))
    candidates = get_candidates(get_candidate_ids(user, following, now))
    return rank(candidates, following, get_interactions(user), now)


def get_candidate_ids(user, following, now):
    # Not your own posts, and not what you liked already
    posts = (
        Post.objects.filter(deleted=False, user__deleted=False, user__is_active=True)
        .exclude(user=user)
        .exclude(id__in=Like.objects.filter(user=user).values("post_id"))
    )
    newest = posts.order_by("-created_at", "-id")
    liked_by_followed = Like.objects.filter(user__in=following).values("post_id")
    sources = [
        newest.filter(user__in=following),
        newest.filter(id__in=liked_by_followed),
        # For new accounts, and to find new authors
        posts.filter(created_at__gte=now - POPULAR_PERIOD)
        .annotate(like_count=Count("likes"))
        .order_by("-like_count", "-id"),
        # Gives posts that nobody liked yet a chance
        newest,
    ]
    ids = set()
    for source in sources:
        ids.update(source.values_list("id", flat=True)[:PER_SOURCE])
    return ids


def get_candidates(ids):
    likes = count_users(Like, ids)
    commenters = count_users(Comment, ids)
    return [
        Candidate(post_id, author_id, created_at, likes.get(post_id, 0), commenters.get(post_id, 0))
        for post_id, author_id, created_at in Post.objects.filter(id__in=ids).values_list(
            "id", "user_id", "created_at"
        )
    ]


def count_users(model, post_ids):
    """{post id: how many different users liked it / commented on it}."""
    return dict(
        model.objects.filter(post__in=post_ids)
        .values("post_id")
        .annotate(users=Count("user_id", distinct=True))
        .values_list("post_id", "users")
    )


def get_affinity(follows, interactions):
    """How close a user is to an author. interactions: from get_interactions."""
    return (FOLLOWED_AFFINITY if follows else 1) + INTERACTION_AFFINITY * math.log1p(interactions)


def get_score(post, affinity, now):
    points = 1 + math.log1p(post.likes + COMMENTER_WEIGHT * post.commenters)
    hours = max((now - post.created_at).total_seconds() / 3600, 0)
    return points / (hours + 2) ** GRAVITY * affinity


def rank(candidates, following, interactions, now):
    """The ids of the candidates, best first."""
    scores = {
        post: get_score(
            post, get_affinity(post.author_id in following, interactions[post.author_id]), now
        )
        for post in candidates
    }
    # The id breaks ties, so the order is the same each time
    ranked = sorted(scores, key=lambda post: (-scores[post], -post.id))
    return [post.id for post in spread_authors(ranked)]


def spread_authors(posts):
    """The same posts, with at most MAX_IN_A_ROW in a row by one author where possible."""
    result, waiting = [], []

    def fits(post):
        last = result[-MAX_IN_A_ROW:]
        return len(last) < MAX_IN_A_ROW or any(other.author_id != post.author_id for other in last)

    for post in posts:
        if not fits(post):
            waiting.append(post)
            continue
        result.append(post)
        # Posts that had to wait come back as soon as they fit
        while (index := next((i for i, held in enumerate(waiting) if fits(held)), None)) is not None:
            result.append(waiting.pop(index))
    return result + waiting
