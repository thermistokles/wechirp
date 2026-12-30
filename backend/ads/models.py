from django.conf import settings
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
