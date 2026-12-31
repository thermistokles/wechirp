from django.conf import settings
from django.core.validators import URLValidator
from django.db import models


class Company(models.Model):
    """Who an advertiser account belongs to. Each account has one company."""

    class Type(models.TextChoices):
        """What the company is about, which will decide its ad prices.

        The frontend has the same list, in src/utils/companyTypes.js.
        """

        SCIENCE = "science", "Science"
        NATURE = "nature", "Nature"
        ENTERTAINMENT = "entertainment", "Entertainment"
        TECHNOLOGY = "technology", "Technology"
        GARDEN = "garden", "Flowers and garden"
        TRAVEL = "travel", "Travel"
        FOOD = "food", "Food"
        SPORT = "sport", "Sport"
        FINANCE = "finance", "Finance"
        FASHION = "fashion", "Fashion"
        CARS = "cars", "Cars"
        OTHER = "other", "Something else"

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="company"
    )
    name = models.CharField(max_length=100)
    company_type = models.CharField(max_length=20, choices=Type.choices)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name_plural = "companies"

    def __str__(self):
        return self.name


class Ad(models.Model):
    class Status(models.TextChoices):
        # New and changed ads wait for an admin (see admin.py)
        IN_REVIEW = "in_review", "In review"
        RUNNING = "running", "Running"
        # By the advertiser
        PAUSED = "paused", "Paused"
        REJECTED = "rejected", "Rejected"

    MAX_LENGTH = 280

    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name="ads")
    # Plain text, not HTML as in posts
    text = models.CharField(max_length=MAX_LENGTH)
    link = models.URLField(max_length=500, validators=[URLValidator(schemes=["http", "https"])])
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.IN_REVIEW)
    # Why it was rejected, shown to the advertiser
    review_note = models.CharField(max_length=300, blank=True)
    likes = models.ManyToManyField(
        settings.AUTH_USER_MODEL, through="AdLike", related_name="liked_ads", blank=True
    )
    deleted = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at", "-id"]

    @property
    def media(self):
        """The photos or video, in order."""
        return [item.media for item in self.ad_media.all()]

    def __str__(self):
        return f"{self.company}: {self.text[:30]}"


class AdMedia(models.Model):
    """A photo or video in an ad."""

    ad = models.ForeignKey(Ad, on_delete=models.CASCADE, related_name="ad_media")
    # Can't be deleted while an ad uses it, except together with the whole account
    media = models.OneToOneField("posts.Media", on_delete=models.RESTRICT, related_name="ad_media")
    position = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ["position"]
        verbose_name_plural = "ad media"

    def __str__(self):
        return f"{self.media} in ad {self.ad_id}"


class AdLike(models.Model):
    """A user's like on an ad. Use Ad.likes."""

    ad = models.ForeignKey(Ad, on_delete=models.CASCADE, related_name="+")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="+")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = [("ad", "user")]

    def __str__(self):
        return f"{self.user_id} likes ad {self.ad_id}"


class AdView(models.Model):
    """Someone saw an ad, and maybe opened its link. Counted once per person per day."""

    ad = models.ForeignKey(Ad, on_delete=models.CASCADE, related_name="views")
    # Empty when the account is gone: advertisers pay for views, so those must stay
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name="+"
    )
    # In UTC
    day = models.DateField()
    created_at = models.DateTimeField(auto_now_add=True)
    # The first time they opened the link that day
    opened_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        unique_together = [("ad", "user", "day")]

    def __str__(self):
        return f"{self.user_id} saw ad {self.ad_id} on {self.day}"
