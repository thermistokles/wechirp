from django.db.models import Count
from rest_framework import generics, status
from rest_framework.response import Response

from users.models import User

from .models import Post, Comment
from .serializers import PostSerializer, CommentSerializer


class PostView(generics.ListCreateAPIView):
    queryset = Post.objects.all()
    serializer_class = PostSerializer

    def get_queryset(self):
        return Post.objects.annotate(comment_count=Count('comments'))

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

    def patch(self, request, *args, **kwargs):
        action = request.query_params.get('action')
        post_id = request.data.get("post_id")
        user_id = request.data.get("user_id")
        post = Post.objects.get(id=post_id)
        user = User.objects.get(id=user_id)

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
