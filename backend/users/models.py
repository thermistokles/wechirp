import uuid

from django.contrib.auth.models import AbstractUser
from django.db import models


def avatar_path(instance, filename):
    # A random name: the uploaded name is neither unique nor safe to use, and a new
    # name for each picture means browsers don't show the old one from their cache
    return f"avatars/{uuid.uuid4().hex}.webp"


class User(AbstractUser):
    class AccountType(models.TextChoices):
        USER = "user"
        # Only uses the advertiser portal; its company is in the ads app
        ADVERTISER = "advertiser"

    # Admins aren't a type: they are the users with Django's is_staff
    account_type = models.CharField(
        max_length=20, choices=AccountType.choices, default=AccountType.USER
    )
    bio = models.TextField(blank=True)
    avatar = models.ImageField(upload_to=avatar_path, blank=True)
    deleted = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    following = models.ManyToManyField(
        'self',
        symmetrical=False,
        through='Follow',
        related_name='followers',
        blank=True
    )

    @property
    def is_advertiser(self):
        return self.account_type == self.AccountType.ADVERTISER


class Follow(models.Model):
    """One user (from_user) following another (to_user). Use User.following and .followers."""

    from_user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='+')
    to_user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='+')
    # Empty for follows from before this was recorded
    created_at = models.DateTimeField(auto_now_add=True, null=True)

    class Meta:
        # The table Django made for User.following before this model was added
        db_table = 'users_user_following'
        unique_together = [('from_user', 'to_user')]

    def __str__(self):
        return f"{self.from_user_id} follows {self.to_user_id}"
