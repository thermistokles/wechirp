from django.db import transaction
from rest_framework import serializers

from users.models import User
from users.serializers import RegisterSerializer

from .models import Company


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
