from decimal import Decimal
from urllib.parse import urlsplit

from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.validators import URLValidator
from django.db import transaction
from rest_framework import serializers

from posts.serializers import MediaSerializer
from posts.uploads import check_combination, claim_uploads
from users.models import User
from users.serializers import RegisterSerializer

from .feed import make_token
from .models import Ad, AdMedia, Company, Price
from .prices import get_price


class CompanyRegisterSerializer(RegisterSerializer):
    """A new advertiser account, with its company."""

    # Optional for normal accounts, but a company has to be reachable
    email = serializers.EmailField()
    company_name = serializers.CharField(max_length=100, write_only=True)
    company_type = serializers.ChoiceField(choices=Company.Type.choices, write_only=True)

    class Meta(RegisterSerializer.Meta):
        fields = RegisterSerializer.Meta.fields + ["company_name", "company_type"]

    @transaction.atomic
    def create(self, validated_data):
        user = super().create(validated_data)
        user.account_type = User.AccountType.ADVERTISER
        user.save(update_fields=["account_type"])
        Company.objects.create(
            user=user,
            name=validated_data["company_name"],
            company_type=validated_data["company_type"],
        )
        return user


class CompanySerializer(serializers.ModelSerializer):
    class Meta:
        model = Company
        fields = ("id", "name", "company_type", "created_at")
        read_only_fields = ("created_at",)


class PriceSerializer(serializers.ModelSerializer):
    price = serializers.FloatField()

    class Meta:
        model = Price
        fields = ("company_type", "price", "share", "updated_at")


class AdSerializer(serializers.ModelSerializer):
    """An ad, for its advertiser. A new or changed ad has to be reviewed (again).

    Changing only the budget needs no review, and a higher one continues an ad that has ended.
    """

    # When sending, only the id of each upload counts
    media = MediaSerializer(many=True, required=False)
    budget = serializers.DecimalField(
        max_digits=7, decimal_places=2, min_value=Decimal(1), max_value=Decimal(10_000)
    )
    price = serializers.FloatField(read_only=True)
    spent = serializers.FloatField(read_only=True)

    class Meta:
        model = Ad
        fields = (
            "id", "text", "link", "media", "budget", "price", "spent", "status", "review_note",
            "created_at", "updated_at",
        )
        read_only_fields = ("status", "review_note", "created_at", "updated_at")

    def validate_link(self, value):
        # DRF drops the model's own validator, and would also accept ftp addresses
        try:
            URLValidator(schemes=["http", "https"])(value)
        except DjangoValidationError:
            raise serializers.ValidationError("Use an address that starts with https://.")
        # https://bank.com@evil.com goes to evil.com
        if "@" in urlsplit(value).netloc:
            raise serializers.ValidationError("Use an address without a username.")
        return value

    @transaction.atomic
    def create(self, validated_data):
        items = validated_data.pop("media", [])
        price = get_price(validated_data["company"].company_type)
        ad = Ad.objects.create(price=price, **validated_data)
        self.set_media(ad, items)
        return ad

    @transaction.atomic
    def update(self, instance, validated_data):
        # Locked, so an admin can't approve it halfway
        ad = Ad.objects.select_for_update().get(pk=instance.pk)
        items = validated_data.pop("media", None)
        budget = validated_data.pop("budget", ad.budget)
        budget_changed = budget != ad.budget
        ad.budget = budget
        changed = any(getattr(ad, name) != value for name, value in validated_data.items())
        if items is not None and [item["id"] for item in items] != [m.id for m in ad.media]:
            changed = True
            self.set_media(ad, items)
        if not changed and not budget_changed:
            return ad

        if ad.count_views() >= ad.max_views:
            raise serializers.ValidationError(
                {"budget": [f"This ad has already spent ${ad.spent:.2f}. Choose a higher budget."]}
            )
        for name, value in validated_data.items():
            setattr(ad, name, value)
        if changed:
            ad.status = Ad.Status.IN_REVIEW
            ad.review_note = ""
        elif ad.status == Ad.Status.ENDED:
            ad.status = Ad.Status.RUNNING
        ad.save()
        return ad

    def set_media(self, ad, items):
        """Uploads that are taken out aren't used any more, so the clean-up deletes them."""
        ids = [item["id"] for item in items]
        current = {media.id: media for media in ad.media}
        new = [media_id for media_id in ids if media_id not in current]
        if len(set(ids)) != len(ids):
            raise serializers.ValidationError({"media": ["Use each photo only once."]})
        available = current | {media.id: media for media in claim_uploads(ad.company.user, new)}
        media = [available[media_id] for media_id in ids]
        check_combination(media)
        ad.ad_media.all().delete()
        AdMedia.objects.bulk_create(
            AdMedia(ad=ad, media=item, position=position) for position, item in enumerate(media)
        )


class FeedAdSerializer(serializers.ModelSerializer):
    """An ad for the people who see it, without what only its advertiser may know."""

    company_name = serializers.CharField(source="company.name")
    avatar = serializers.ImageField(source="company.user.avatar")
    media = MediaSerializer(many=True)
    like_count = serializers.IntegerField()
    liked = serializers.BooleanField()
    token = serializers.SerializerMethodField()

    class Meta:
        model = Ad
        fields = (
            "id", "company_name", "avatar", "text", "link", "media", "like_count", "liked", "token",
        )

    def get_token(self, ad):
        """Sent back when the user sees or opens the ad (see feed.py)."""
        return make_token(ad, self.context["request"].user)
