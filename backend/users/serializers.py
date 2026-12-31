import html
import re

from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator
from django.core.exceptions import ValidationError as DjangoValidationError
from django.utils.encoding import force_str
from django.utils.html import strip_tags
from django.utils.http import urlsafe_base64_decode
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from backend.images import process_image

from .models import User


def get_text_length(content):
    """Characters in HTML from the editor: its text, with each line break as one.

    The frontend counts the same way (getBioLength in src/utils/bio.js).
    """
    with_line_breaks = re.sub(r"<br\s*/?>|</p>(?=<p[\s>])", "\n", content)
    return len(html.unescape(strip_tags(with_line_breaks)))


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = ["username", "email", "password"]

    def validate(self, attrs):
        # The same password rules as the password reset (AUTH_PASSWORD_VALIDATORS).
        # An unsaved user lets the similarity check compare with the username and email.
        user = User(username=attrs.get("username"), email=attrs.get("email"))
        try:
            validate_password(attrs["password"], user)
        except DjangoValidationError as error:
            raise serializers.ValidationError({"password": list(error.messages)})
        return attrs

    def create(self, validated_data):
        user = User.objects.create_user(
            username=validated_data["username"],
            email=validated_data.get("email"),
            password=validated_data["password"]
        )
        return user


class MyTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        # 1. Get the original data (which contains 'access' and 'refresh')
        data = super().validate(attrs)
        data['user'] = {
            'id': self.user.id,
            'username': self.user.username,
            'email': self.user.email,
            'account_type': self.user.account_type,
            'avatar': UserSerializer(self.user, context=self.context).data['avatar'],
        }
        return data


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ('id', 'username', 'email', 'avatar', 'created_at', 'updated_at', 'following')
        # Only AvatarView changes it, after checking the file
        read_only_fields = ('avatar',)


class UserProfileSerializer(serializers.ModelSerializer):
    """One user's public profile. Leaves out the email, which only its owner should see."""

    followers_count = serializers.IntegerField(read_only=True)
    following_count = serializers.IntegerField(read_only=True)
    posts_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = User
        fields = (
            'id', 'username', 'bio', 'avatar', 'created_at',
            'followers_count', 'following_count', 'posts_count',
        )


class CurrentUserSerializer(serializers.ModelSerializer):
    """The logged-in user's own account, for the settings page. Username and dates are read-only."""

    BIO_MAX_LENGTH = 160  # visible characters
    BIO_MAX_HTML_LENGTH = 5000  # with tags and link addresses

    email = serializers.EmailField()
    bio = serializers.CharField(allow_blank=True, max_length=BIO_MAX_HTML_LENGTH, required=False)

    class Meta:
        model = User
        fields = ('id', 'username', 'email', 'bio', 'avatar', 'account_type', 'created_at')
        read_only_fields = ('id', 'username', 'avatar', 'account_type', 'created_at')

    def validate_bio(self, value):
        if get_text_length(value) > self.BIO_MAX_LENGTH:
            raise serializers.ValidationError(f"Use {self.BIO_MAX_LENGTH} characters or fewer.")
        return value

    def validate_email(self, value):
        # Password reset emails go to every account with the address, so don't let
        # an account take an address that another one already uses
        taken = User.objects.filter(email__iexact=value).exclude(pk=self.instance.pk).exists()
        if taken:
            raise serializers.ValidationError("Another account already uses this email address.")
        return value


class AvatarSerializer(serializers.Serializer):
    """A new profile picture."""

    SIZE = 400  # pixels; the largest one on screen is 88, or 264 on a phone with 3x pixels

    file = serializers.FileField(write_only=True)

    def validate_file(self, value):
        return process_image(value, self.SIZE, square=True).file


class PasswordChangeSerializer(serializers.Serializer):
    current_password = serializers.CharField(write_only=True)
    new_password = serializers.CharField(write_only=True)

    def validate_current_password(self, value):
        if not self.context["request"].user.check_password(value):
            raise serializers.ValidationError("Your current password is incorrect.")
        return value

    def validate(self, attrs):
        try:
            validate_password(attrs["new_password"], self.context["request"].user)
        except DjangoValidationError as error:
            raise serializers.ValidationError({"new_password": list(error.messages)})
        return attrs

    def save(self):
        user = self.context["request"].user
        user.set_password(self.validated_data["new_password"])
        user.save(update_fields=["password"])
        return user


class PasswordResetRequestSerializer(serializers.Serializer):
    email = serializers.EmailField()


class PasswordResetConfirmSerializer(serializers.Serializer):
    """Checks the uid and token from the reset link, then sets the new password."""

    uid = serializers.CharField()
    token = serializers.CharField()
    new_password = serializers.CharField(write_only=True)

    invalid_link_message = "This reset link is invalid or has expired. Please request a new one."

    def validate(self, attrs):
        try:
            user_id = force_str(urlsafe_base64_decode(attrs["uid"]))
            user = User.objects.get(pk=user_id, is_active=True, deleted=False)
        except (TypeError, ValueError, OverflowError, User.DoesNotExist):
            user = None

        if user is None or not default_token_generator.check_token(user, attrs["token"]):
            raise serializers.ValidationError({"token": [self.invalid_link_message]})

        # Django's password rules from AUTH_PASSWORD_VALIDATORS (length, common passwords...)
        try:
            validate_password(attrs["new_password"], user)
        except DjangoValidationError as error:
            raise serializers.ValidationError({"new_password": list(error.messages)})

        attrs["user"] = user
        return attrs

    def save(self):
        user = self.validated_data["user"]
        # Changing the password also invalidates the reset token
        user.set_password(self.validated_data["new_password"])
        user.save(update_fields=["password"])
        return user
