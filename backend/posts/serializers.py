from django.db import transaction
from rest_framework import serializers

from backend.images import process_image
from backend.videos import MAX_UPLOAD_BYTES as MAX_VIDEO_BYTES, get_container
from users.serializers import UserSerializer

from .models import Post, Comment, Media
from .uploads import MAX_PHOTOS, check_combination, claim_uploads


class MediaUploadSerializer(serializers.Serializer):
    """A new photo, or a video that the worker still has to convert."""

    MAX_PHOTO_SIZE = 2048  # pixels on the longest side
    # Per user, so one person can't keep the worker busy
    MAX_PROCESSING = 3

    file = serializers.FileField()

    def validate_file(self, value):
        if get_container(value) is None:
            photo = process_image(value, self.MAX_PHOTO_SIZE)
            return {"file": photo.file, "width": photo.width, "height": photo.height}

        if value.size > MAX_VIDEO_BYTES:
            raise serializers.ValidationError(
                f"Videos can be at most {MAX_VIDEO_BYTES // 1024 // 1024} MB."
            )
        processing = Media.objects.filter(
            owner=self.context["request"].user, status=Media.Status.PROCESSING
        )
        if processing.count() >= self.MAX_PROCESSING:
            raise serializers.ValidationError("Wait until your other videos are ready.")
        value.name = "original.upload"
        return {"file": value, "kind": Media.Kind.VIDEO, "status": Media.Status.PROCESSING}

    def create(self, validated_data):
        return Media.objects.create(owner=validated_data["owner"], **validated_data["file"])

    def to_representation(self, instance):
        return MediaSerializer(instance, context=self.context).data


class MediaSerializer(serializers.ModelSerializer):
    """A photo or video in a post. A new post sends only the id of each upload."""

    id = serializers.IntegerField()
    url = serializers.SerializerMethodField()

    class Meta:
        model = Media
        fields = (
            'id', 'kind', 'status', 'error', 'url', 'poster', 'width', 'height', 'duration',
        )
        read_only_fields = (
            'kind', 'status', 'error', 'poster', 'width', 'height', 'duration',
        )

    def get_url(self, media):
        # The original of a video can contain the place where it was filmed: never show it
        if media.status != Media.Status.READY:
            return None
        return self.context["request"].build_absolute_uri(media.file.url)


class PostSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)
    comment_count = serializers.IntegerField(read_only=True)
    content = serializers.CharField(allow_blank=True, default="")
    media = MediaSerializer(many=True, required=False)

    class Meta:
        model = Post
        fields = ('id', 'user', 'content', 'media', 'likes', 'comment_count', 'created_at', 'updated_at')

    def validate_media(self, value):
        if len(value) > MAX_PHOTOS:
            raise serializers.ValidationError(f"A post can have at most {MAX_PHOTOS} photos.")
        return value

    def validate(self, attrs):
        if not attrs["content"] and not attrs.get("media"):
            raise serializers.ValidationError({"content": ["Write something, or add a photo or video."]})
        return attrs

    @transaction.atomic
    def create(self, validated_data):
        items = validated_data.pop("media", [])
        post = super().create(validated_data)

        uploads = claim_uploads(post.user, [item["id"] for item in items])
        check_combination(uploads)
        for position, media in enumerate(uploads):
            media.post = post
            media.position = position
            media.save(update_fields=["post", "position"])
        return post


class CommentSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)

    class Meta:
        model = Comment
        fields = ('id', 'user', 'content', 'created_at', 'updated_at')
