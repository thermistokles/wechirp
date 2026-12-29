from rest_framework import generics
from rest_framework.exceptions import ValidationError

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
