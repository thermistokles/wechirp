from rest_framework import serializers

from users.models import User


class RecommendedUserSerializer(serializers.ModelSerializer):
    """A user to follow, and why. Leaves out the email, which only its owner should see."""

    reason = serializers.CharField(read_only=True)

    class Meta:
        model = User
        fields = ('id', 'username', 'avatar', 'created_at', 'reason')
