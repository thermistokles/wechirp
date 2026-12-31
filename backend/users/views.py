import logging

from django.db import transaction
from django.db.models import Count, Q
from django.shortcuts import get_object_or_404

from rest_framework import generics, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework_simplejwt.views import TokenObtainPairView

from .emails import send_password_reset_email
from .models import User
from .serializers import (
    AvatarSerializer,
    CurrentUserSerializer,
    PasswordChangeSerializer,
    MyTokenObtainPairSerializer,
    PasswordResetConfirmSerializer,
    PasswordResetRequestSerializer,
    RegisterSerializer,
    UserProfileSerializer,
    UserSerializer,
)

logger = logging.getLogger(__name__)


class UserView(generics.ListCreateAPIView):
    # Advertisers aren't people to follow
    queryset = User.objects.filter(account_type=User.AccountType.USER)
    serializer_class = UserSerializer

    def patch(self, request, *args, **kwargs):
        action = request.query_params.get('action')
        followee_id = request.data.get("followee_id")
        user = self.request.user

        if action == 'follow':
            #Already followed
            if user.following.filter(id=followee_id).exists():
                return Response(
                    {"message": "User already followed"},
                    status=status.HTTP_400_BAD_REQUEST
                )

            followee = get_object_or_404(self.get_queryset(), id=followee_id)
            user.following.add(followee)
            return Response(
                {"message": "User followed"},
                status=status.HTTP_200_OK
            )

        #Not following
        elif action == 'unfollow':
            if not user.following.filter(id=followee_id).exists():
                return Response(
                    {"message": "User not followed"},
                    status=status.HTTP_400_BAD_REQUEST
                )
            user.following.remove(followee_id)
            return Response(
                {"message": "User unfollowed"},
                status=status.HTTP_200_OK
            )


class UserDetailView(generics.RetrieveAPIView):
    """GET /api/user/<pk>/: one user's profile, with follower, following and post counts."""

    serializer_class = UserProfileSerializer

    def get_queryset(self):
        # Deleted and deactivated accounts get a 404, and so do advertisers
        return User.objects.filter(
            deleted=False, is_active=True, account_type=User.AccountType.USER
        ).annotate(
            followers_count=Count('followers', distinct=True),
            following_count=Count('following', distinct=True),
            posts_count=Count('posts', filter=Q(posts__deleted=False), distinct=True),
        )


class CurrentUserView(generics.RetrieveUpdateAPIView):
    """GET/PATCH /api/user/me/: the logged-in user's own email and bio."""

    serializer_class = CurrentUserSerializer
    permission_classes = [IsAuthenticated]  # Advertisers too
    http_method_names = ["get", "patch", "head", "options"]

    def get_object(self):
        return self.request.user


class AvatarView(generics.GenericAPIView):
    """PUT/DELETE /api/user/me/avatar/: sets or removes the logged-in user's profile picture."""

    serializer_class = AvatarSerializer
    permission_classes = [IsAuthenticated]  # Advertisers too
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "media_upload"

    def put(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        return self.save_avatar(serializer.validated_data["file"])

    def delete(self, request, *args, **kwargs):
        return self.save_avatar("")

    def save_avatar(self, file):
        user = self.request.user
        storage, old_name = user.avatar.storage, user.avatar.name
        user.avatar = file
        user.save(update_fields=["avatar", "updated_at"])
        if old_name:
            transaction.on_commit(lambda: storage.delete(old_name))
        return Response(CurrentUserSerializer(user, context=self.get_serializer_context()).data)


class PasswordChangeView(generics.GenericAPIView):
    """POST /api/password/change/: needs the current password. Other sessions stay logged in."""

    serializer_class = PasswordChangeSerializer
    permission_classes = [IsAuthenticated]  # Advertisers too
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "password_change"

    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response({"detail": "Your password has been changed."}, status=status.HTTP_200_OK)


class MyTokenObtainPairView(TokenObtainPairView):
    serializer_class = MyTokenObtainPairSerializer


class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = RegisterSerializer
    # Open route: anyone can register. No authentication either, so a stale or
    # invalid token sent along with the request can't make it fail with 401.
    permission_classes = [AllowAny]
    authentication_classes = []


class PasswordResetRequestView(generics.GenericAPIView):
    """Emails a password reset link to the accounts with this email address."""

    serializer_class = PasswordResetRequestSerializer
    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "password_reset"

    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        users = User.objects.filter(
            email__iexact=serializer.validated_data["email"], is_active=True, deleted=False
        )
        for user in users:
            if not user.has_usable_password():
                continue
            try:
                send_password_reset_email(user)
            except Exception:
                # Logged rather than returned, so the response never depends on the account existing
                logger.exception("Could not send the password reset email to user %s", user.pk)

        # The same answer whether or not an account exists, so this can't be used to find accounts
        return Response(
            {"detail": "If an account exists for this email, we've sent a link to reset the password."},
            status=status.HTTP_200_OK,
        )


class PasswordResetConfirmView(generics.GenericAPIView):
    """Sets a new password, given the uid and token from the reset link."""

    serializer_class = PasswordResetConfirmSerializer
    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "password_reset_confirm"

    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(
            {"detail": "Your password has been reset. You can now sign in."},
            status=status.HTTP_200_OK,
        )
