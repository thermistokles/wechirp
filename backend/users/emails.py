from django.conf import settings
from django.contrib.auth.tokens import default_token_generator
from django.core.mail import send_mail
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode


def build_password_reset_link(user):
    """Link to the frontend's reset page, with the user id and a signed token that expires."""
    uid = urlsafe_base64_encode(force_bytes(user.pk))
    token = default_token_generator.make_token(user)
    return f"{settings.FRONTEND_URL.rstrip('/')}/reset-password/{uid}/{token}"


def send_password_reset_email(user):
    link = build_password_reset_link(user)
    hours = settings.PASSWORD_RESET_TIMEOUT // 3600
    message = (
        f"Hi {user.username},\n\n"
        "Someone asked to reset the password of your WeChirp account. "
        "To choose a new password, open this link:\n\n"
        f"{link}\n\n"
        f"The link expires in {hours} hour{'s' if hours != 1 else ''} and works only once. "
        "If you didn't ask for this, you can ignore this email: your password stays the same.\n"
    )
    send_mail(
        subject="Reset your WeChirp password",
        message=message,
        from_email=None,  # DEFAULT_FROM_EMAIL
        recipient_list=[user.email],
    )
