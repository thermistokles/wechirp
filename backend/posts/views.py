from django.db.models import Count
from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from .models import Post, Comment
from .pagination import PostCursorPagination
from .serializers import PostSerializer, CommentSerializer


class PostView(generics.ListCreateAPIView):
    queryset = Post.objects.all()
    serializer_class = PostSerializer
    # Paginated: see PostCursorPagination for the response shape
    pagination_class = PostCursorPagination

    def get_queryset(self):
        # Newest first, without soft-deleted posts (the paginator sets the order).
        # ?user_id=<id> returns only that user's posts (for profile pages).
        queryset = (
            Post.objects.filter(deleted=False)
            .annotate(comment_count=Count('comments'))
        )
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
