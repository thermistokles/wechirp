import logging

from django.db.models import Q
from django.shortcuts import get_object_or_404
from kombu.exceptions import OperationalError
from rest_framework import generics, status
from rest_framework.exceptions import APIException, ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle

from .models import Post, Comment, Media
from .pagination import PostCursorPagination
from .queries import get_posts
from .serializers import (
    CommentSerializer,
    MediaSerializer,
    MediaUploadSerializer,
    PostSerializer,
)
from .tasks import process_video
from .uploads import get_unused_uploads

logger = logging.getLogger(__name__)


class PostView(generics.ListCreateAPIView):
    queryset = Post.objects.all()
    serializer_class = PostSerializer
    # Paginated: see PostCursorPagination for the response shape
    pagination_class = PostCursorPagination

    def get_queryset(self):
        # Newest first, without soft-deleted posts (the paginator sets the order).
        # ?user_id=<id> returns only that user's posts (for profile pages).
        # ?feed=following returns those of the users you follow, and your own.
        queryset = get_posts()
        feed = self.request.query_params.get('feed')
        if feed is not None:
            if feed != 'following':
                raise ValidationError({"feed": ["Must be 'following'."]})
            user = self.request.user
            queryset = queryset.filter(Q(user=user) | Q(user__in=user.following.all()))
        user_id = self.request.query_params.get('user_id')
        if user_id is not None:
            if not user_id.isdigit():
                raise ValidationError({"user_id": ["Must be a user id."]})
            queryset = queryset.filter(user_id=user_id)
        return queryset

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

    def patch(self, request, *args, **kwargs):
        action = request.query_params.get('action')
        post_id = request.data.get("post_id")
        if post_id is None:
            return Response(
                {"post_id": ["This field is required."]},
                status=status.HTTP_400_BAD_REQUEST
            )
        post = get_object_or_404(Post, id=post_id)
        # Likes always belong to the logged-in user, never to an id sent by the client
        user = request.user

        if action == "like":
            if post.likes.filter(id=user.id).exists():
                return Response(
                    {"message": "Post already liked"},
                    status=status.HTTP_400_BAD_REQUEST
                )

            post.likes.add(user)

            return Response(
                {"message": "Post liked"},
                status=status.HTTP_200_OK
            )

        elif action == "unlike":
            if not post.likes.filter(id=user.id).exists():
                return Response(
                    {"message": "Post never liked"},
                    status=status.HTTP_400_BAD_REQUEST
                )
            post.likes.remove(user)

            return Response(
                {"message": "Post unliked"},
                status=status.HTTP_200_OK
            )

        return Response(
            {"error": "Invalid action"},
            status=status.HTTP_400_BAD_REQUEST
        )


class CommentView(generics.ListCreateAPIView):
    queryset = Comment.objects.all()
    serializer_class = CommentSerializer

    def perform_create(self, serializer):
        post_id = self.request.data["post_id"]
        post = Post.objects.get(id=post_id)
        serializer.save(user=self.request.user, post=post)

    def get_queryset(self):
        queryset = Comment.objects.all()
        post_id = self.request.query_params.get('post_id')
        if post_id is not None:
            # Filter the comments to only return ones matching this post
            queryset = queryset.filter(post_id=post_id)

        return queryset


class MediaView(generics.CreateAPIView):
    """POST /api/media: uploads a photo or video (as `file`), to send its id with a new post.

    A video has the status "processing" at first; ask for it again until it's "ready".
    """

    serializer_class = MediaUploadSerializer
    permission_classes = [IsAuthenticated]  # Advertisers too, for their ads
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "media_upload"

    def perform_create(self, serializer):
        media = serializer.save(owner=self.request.user)
        if media.status == Media.Status.PROCESSING:
            try:
                process_video.delay(media.id)
            except OperationalError as error:
                # The queue (Redis) can't be reached
                logger.exception("Could not send video %s to the worker", media.id)
                media.delete()
                raise VideosUnavailable() from error


class VideosUnavailable(APIException):
    status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    default_detail = "Videos can't be processed right now. Please try again later."


class MediaDetailView(generics.RetrieveDestroyAPIView):
    """GET/DELETE /api/media/<pk>: one of your uploads that isn't used yet."""

    serializer_class = MediaSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return get_unused_uploads().filter(owner=self.request.user)
