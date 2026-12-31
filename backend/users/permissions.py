from rest_framework.permissions import IsAuthenticated


class IsMember(IsAuthenticated):
    """Normal accounts, not advertisers. The default for every route (see settings.py)."""

    def has_permission(self, request, view):
        return super().has_permission(request, view) and not request.user.is_advertiser


class IsAdvertiser(IsAuthenticated):
    def has_permission(self, request, view):
        return super().has_permission(request, view) and request.user.is_advertiser
