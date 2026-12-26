import uuid

from django.contrib.auth.models import AbstractUser
from django.db import models


def avatar_path(instance, filename):
    # A random name: the uploaded name is neither unique nor safe to use, and a new
    # name for each picture means browsers don't show the old one from their cache
    return f"avatars/{uuid.uuid4().hex}.webp"


class User(AbstractUser):
    bio = models.TextField(blank=True)
    avatar = models.ImageField(upload_to=avatar_path, blank=True)
    deleted = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    following = models.ManyToManyField(
        'self',
        symmetrical=False,
        related_name='followers',
        blank=True
    )
