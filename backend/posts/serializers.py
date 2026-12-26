from django.db import transaction
from rest_framework import serializers

from backend.images import process_image
from users.serializers import UserSerializer

from .models import Post, Comment, Media


class MediaUploadSerializer(serializers.Serializer):
    MAX_SIZE = 2048  # pixels on the longest side

    file = serializers.FileField()

    def validate_file(self, value):
        return process_image(value, self.MAX_SIZE)

    def create(self, validated_data):
        photo = validated_data["file"]
        return Media.objects.create(
            owner=validated_data["owner"], file=photo.file, width=photo.width, height=photo.height
        )

    def to_representation(self, instance):
        return MediaSerializer(instance, context=self.context).data


class MediaSerializer(serializers.ModelSerializer):
    """A photo in a post. A new post sends only the id of each upload and its alt_text."""

    id = serializers.IntegerField()
    url = serializers.FileField(source="file", read_only=True)

    class Meta:
        model = Media
        fields = ('id', 'kind', 'url', 'width', 'height', 'alt_text')
        read_only_fields = ('kind', 'width', 'height')


class PostSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    comment_count = serializers.IntegerField(read_only=True)
    content = serializers.CharField(allow_blank=True, default="")
    media = MediaSerializer(many=True, required=False)

    MAX_PHOTOS = 4

    class Meta:
        model = Post
        fields = ('id', 'user', 'content', 'media', 'likes', 'comment_count', 'created_at', 'updated_at')

    def validate_media(self, value):
        if len(value) > self.MAX_PHOTOS:
            raise serializers.ValidationError(f"A post can have at most {self.MAX_PHOTOS} photos.")
        return value

    def validate(self, attrs):
        if not attrs["content"] and not attrs.get("media"):
            raise serializers.ValidationError({"content": ["Write something or add a photo."]})
        return attrs

    @transaction.atomic
    def create(self, validated_data):
        photos = validated_data.pop("media", [])
        post = super().create(validated_data)
        for position, photo in enumerate(photos):
            # Only the author's own uploads that aren't in a post yet. Checked in the
            # update itself, so two posts sent at once can't both take the same photo.
            updated = Media.objects.filter(
                id=photo["id"], owner=post.user, post__isnull=True
            ).update(post=post, position=position, alt_text=photo.get("alt_text", ""))
            if not updated:
                raise serializers.ValidationError(
                    {"media": ["A photo is no longer available. Remove it and add it again."]}
                )
        return post


class CommentSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)

    class Meta:
        model = Comment
        fields = ('id', 'user', 'content', 'created_at', 'updated_at')
