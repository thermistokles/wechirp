import uuid
from pathlib import Path

from django.conf import settings
from django.db import models


class Post(models.Model):
    # Relationship to the user who created the post
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="posts"
    )

    # Main post content; blank when the post has only photos or a video (see Media)
    content = models.TextField(blank=True)

    # Users who liked the post
    likes = models.ManyToManyField(
        settings.AUTH_USER_MODEL,
        through="Like",
        related_name="liked_posts",
        blank=True
    )

    deleted = models.BooleanField(default=False)

    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def total_likes(self):
        return self.likes.count()

    def __str__(self):
        return f"{self.user.username} - {self.content[:30]}"


class Like(models.Model):
    """A user's like on a post. Use Post.likes and User.liked_posts."""

    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name="+")
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="+"
    )
    # Empty for likes from before this was recorded
    created_at = models.DateTimeField(auto_now_add=True, null=True)

    class Meta:
        # The table Django made for Post.likes before this model was added
        db_table = "posts_post_likes"
        unique_together = [("post", "user")]

    def __str__(self):
        return f"{self.user_id} likes post {self.post_id}"


class Comment(models.Model):
    # Link the comment to a specific post
    post = models.ForeignKey(
        Post,
        on_delete=models.CASCADE,
        related_name="comments"
    )

    # Link the comment to the user who wrote it
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="comments"
    )

    content = models.TextField()

    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Comment by {self.user.username} on {self.post.id}"


def media_path(instance, filename):
    # A random name: the uploaded name is neither unique nor safe to use, and nobody
    # can guess the address of a file that isn't posted yet. Only our own code names the
    # file here, so the ending is safe.
    return f"posts/{uuid.uuid4().hex}{Path(filename).suffix}"


class Media(models.Model):
    """A photo or video in a post. It's uploaded first, and gets its post when that is sent."""

    class Kind(models.TextChoices):
        IMAGE = "image"
        VIDEO = "video"

    class Status(models.TextChoices):
        # A video that the worker still has to convert; `file` is the original until then
        PROCESSING = "processing"
        READY = "ready"
        FAILED = "failed"

    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="media"
    )

    # Empty until posted; delete_unused_media removes uploads that never are
    post = models.ForeignKey(
        Post,
        on_delete=models.CASCADE,
        related_name="media",
        blank=True,
        null=True
    )

    kind = models.CharField(max_length=10, choices=Kind.choices, default=Kind.IMAGE)
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.READY)
    # Why a video failed, shown to the user
    error = models.CharField(max_length=200, blank=True)

    file = models.FileField(upload_to=media_path)
    # 0 until a video is ready
    width = models.PositiveIntegerField(default=0)
    height = models.PositiveIntegerField(default=0)

    # Only for videos: a preview picture, and the length in seconds
    poster = models.FileField(upload_to=media_path, blank=True)
    duration = models.FloatField(null=True, blank=True)

    # Order within the post
    position = models.PositiveSmallIntegerField(default=0)

    # Not used: the app no longer asks for descriptions. Kept because dropping the column
    # would delete the ones written before.
    alt_text = models.CharField(max_length=300, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["position", "id"]
        verbose_name_plural = "media"

    def __str__(self):
        return f"{self.kind} {self.id} by {self.owner.username}"
