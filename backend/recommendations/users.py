"""Who to follow.

Each signal gives points to some users, and the users with the most points come first:

- Connections: people you follow also follow them. Each connection counts for
  1 / log(2 + how many users the connection follows), an idea from the Adamic-Adar index:
  someone who follows 10 people says more about you than someone who follows everyone.
- They follow you.
- You liked or commented on their posts. Logarithmic, so the 1st like counts more than the 50th.
- They posted recently. This only helps users who already have points from another signal.

If that finds too few users, e.g. for a new account, popular users fill the rest.
"""

import math
from collections import Counter, defaultdict
from datetime import timedelta

from django.db.models import Count, Exists, OuterRef
from django.utils import timezone

from posts.models import Comment, Like, Post
from users.models import Follow, User

# Starting guesses. Measure changes with `python manage.py evaluate_recommendations`.
CONNECTION_WEIGHT = 1.0
FOLLOWS_YOU_WEIGHT = 0.5
INTERACTION_WEIGHT = 0.5
ACTIVE_WEIGHT = 0.25
ACTIVE_PERIOD = timedelta(days=14)


def recommend_users(user, limit):
    """At most `limit` users that `user` doesn't follow yet, best first, each with a `reason`."""
    following = set(Follow.objects.filter(from_user=user).values_list("to_user_id", flat=True))
    excluded = following | {user.id}

    connections = get_connections(following)
    followers = set(Follow.objects.filter(to_user=user).values_list("from_user_id", flat=True))
    interactions = get_interactions(user)

    candidate_ids = (connections.keys() | followers | interactions.keys()) - excluded
    candidates = with_activity(User.objects.filter(id__in=candidate_ids))

    scored = []
    for candidate in candidates:
        connected = connections.get(candidate.id, [])
        points = get_points(connected, candidate.id in followers, interactions[candidate.id])
        score = sum(points.values()) + ACTIVE_WEIGHT * candidate.is_active_author
        # The reason shown is the signal that gave the most points
        candidate.reason = describe(max(points, key=points.get), connected)
        scored.append((score, candidate))

    # The id breaks ties, so the order is the same each time
    scored.sort(key=lambda item: (-item[0], item[1].id))
    results = [candidate for _, candidate in scored[:limit]]

    if len(results) < limit:
        found = excluded | {candidate.id for candidate in results}
        results += get_popular_users(found, limit - len(results))
    return results


def get_points(connected, follows_you, interactions):
    """The points one user gets from each signal. connected: from weigh_connections."""
    return {
        "connections": CONNECTION_WEIGHT * sum(weight for weight, _ in connected),
        "follows_you": FOLLOWS_YOU_WEIGHT * follows_you,
        "interactions": INTERACTION_WEIGHT * math.log1p(interactions),
    }


def adamic_adar(follow_count):
    """How much a connection who follows this many users counts."""
    return 1 / math.log(2 + follow_count)


def get_connections(following):
    """{user id: [(weight, username), ...]}: who among `following` follows each user."""
    follows = Follow.objects.filter(
        from_user__in=following, from_user__deleted=False, from_user__is_active=True
    ).values_list("from_user__username", "to_user_id")
    return weigh_connections(list(follows))


def weigh_connections(follows, weight=adamic_adar):
    """{user id: [(weight, connection), ...]} from the follows [(connection, user id), ...]."""
    follow_counts = Counter(connection for connection, _ in follows)
    connections = defaultdict(list)
    for connection, user_id in follows:
        connections[user_id].append((weight(follow_counts[connection]), connection))
    return connections


def get_interactions(user):
    """{author id: how many of their posts `user` liked, plus how many they commented on}."""
    interactions = Counter()
    for model in (Like, Comment):
        authors = (
            model.objects.filter(user=user, post__deleted=False)
            .values("post__user_id")
            .annotate(posts=Count("post_id", distinct=True))
            .values_list("post__user_id", "posts")
        )
        for author_id, posts in authors:
            interactions[author_id] += posts
    return interactions


def with_activity(users):
    """Without advertisers, deleted and deactivated accounts, and with `is_active_author` (posted recently)."""
    recent_posts = Post.objects.filter(
        user=OuterRef("pk"), deleted=False, created_at__gte=timezone.now() - ACTIVE_PERIOD
    )
    return users.filter(
        deleted=False, is_active=True, account_type=User.AccountType.USER
    ).annotate(
        is_active_author=Exists(recent_posts)
    )


def get_popular_users(excluded, limit):
    """Users who posted recently first, then those with the most followers."""
    users = list(
        with_activity(User.objects.exclude(id__in=excluded))
        .annotate(followers_count=Count("followers"))
        .order_by("-is_active_author", "-followers_count", "id")[:limit]
    )
    for user in users:
        user.reason = "Popular on WeChirp" if user.followers_count else "New to you"
    return users


def describe(signal, connected):
    if signal == "follows_you":
        return "Follows you"
    if signal == "interactions":
        return "You interacted with their posts"
    # Name the connection that counted the most
    _, username = min(connected, key=lambda item: (-item[0], item[1]))
    others = len(connected) - 1
    if others == 0:
        return f"Followed by {username}"
    return f"Followed by {username} and {others} other{'' if others == 1 else 's'}"
