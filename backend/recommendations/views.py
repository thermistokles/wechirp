from rest_framework import generics
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.utils.urls import replace_query_param

from posts.queries import get_posts
from posts.serializers import PostSerializer

from .feed import get_feed
from .serializers import RecommendedUserSerializer
from .users import recommend_users


class UserRecommendationsView(generics.ListAPIView):
    """GET /api/recommendations/users: people the logged-in user may want to follow, best first."""

    serializer_class = RecommendedUserSerializer
    DEFAULT_LIMIT = 10
    MAX_LIMIT = 50

    def get_queryset(self):
        return recommend_users(self.request.user, self.get_limit())

    def get_limit(self):
        limit = self.request.query_params.get('limit', str(self.DEFAULT_LIMIT))
        if not (limit.isascii() and limit.isdigit() and 1 <= int(limit) <= self.MAX_LIMIT):
            raise ValidationError({"limit": [f"Must be a number from 1 to {self.MAX_LIMIT}."]})
        return int(limit)


class PostRecommendationsView(generics.ListAPIView):
    """GET /api/recommendations/posts: the "For you" feed, best first.

    The same shape as GET /api/post: { next, previous, results }. Here the cursor is a place
    in the ranking that was saved for the user (feed.py), and previous is always null.
    """

    serializer_class = PostSerializer
    PAGE_SIZE = 20

    def list(self, request, *args, **kwargs):
        cursor = request.query_params.get('cursor')
        start = self.get_start(cursor)
        ids = get_feed(request.user, first_page=cursor is None)
        end = start + self.PAGE_SIZE

        # The query doesn't keep the order. Posts deleted since the ranking are left out.
        posts = get_posts().filter(user__deleted=False, user__is_active=True).in_bulk(ids[start:end])
        page = [posts[post_id] for post_id in ids[start:end] if post_id in posts]

        next_url = None
        if end < len(ids):
            next_url = replace_query_param(request.build_absolute_uri(), 'cursor', end)
        return Response(
            {"next": next_url, "previous": None, "results": self.get_serializer(page, many=True).data}
        )

    def get_start(self, cursor):
        if cursor is None:
            return 0
        if not (cursor.isascii() and cursor.isdigit() and len(cursor) < 10):
            raise ValidationError({"cursor": ["Invalid cursor."]})
        return int(cursor)
