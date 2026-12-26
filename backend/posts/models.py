import uuid

from django.conf import settings
from django.db import models


class Post(models.Model):
    # Relationship to the user who created the post
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="posts"
    )

    # Main post content; blank when the post has only photos (see Media)
    content = models.TextField(blank=True)

    # Users who liked the post
    likes = models.ManyToManyField(
        settings.AUTH_USER_MODEL,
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
    # can guess the address of a photo that isn't posted yet
    return f"posts/{uuid.uuid4().hex}.webp"


class Media(models.Model):
    """A photo in a post. It's uploaded first, and gets its post when that is sent."""

    class Kind(models.TextChoices):
        IMAGE = "image"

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
    file = models.FileField(upload_to=media_path)
    width = models.PositiveIntegerField()
    height = models.PositiveIntegerField()

    # Order within the post
    position = models.PositiveSmallIntegerField(default=0)

    # Describes the photo for people who can't see it
    alt_text = models.CharField(max_length=300, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["position", "id"]
        verbose_name_plural = "media"

    def __str__(self):
        return f"{self.kind} {self.id} by {self.owner.username}"
