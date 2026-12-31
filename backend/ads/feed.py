"""Which ads a user sees between the posts, and counting that they saw or opened them."""

from django.core.signing import BadSignature, TimestampSigner
from django.db.models import Count, Exists, OuterRef
from django.utils import timezone

from .models import Ad, AdLike, AdView

# The app shows one after every 8 posts, each ad once
MAX_ADS = 20

# How long after getting an ad a user can still see or open it, in seconds
TOKEN_AGE = 24 * 60 * 60

signer = TimestampSigner(salt="ads.feed")


def running_ads():
    return Ad.objects.filter(
        status=Ad.Status.RUNNING,
        deleted=False,
        company__user__deleted=False,
        company__user__is_active=True,
    )


def get_ads(user):
    """The ads for `user`: those they haven't seen today first, otherwise in random order."""
    seen_today = AdView.objects.filter(ad=OuterRef("pk"), user=user, day=timezone.localdate())
    return (
        running_ads()
        .annotate(
            like_count=Count("likes"),
            liked=Exists(AdLike.objects.filter(ad=OuterRef("pk"), user=user)),
            seen_today=Exists(seen_today),
        )
        .select_related("company__user")
        .prefetch_related("ad_media__media")
        .order_by("seen_today", "?")[:MAX_ADS]
    )


def make_token(ad, user):
    """Proves that the server gave this ad to this user.

    Views cost the advertiser money, so nobody can report one for an ad they didn't get.
    """
    return signer.sign(f"{ad.pk}-{user.pk}")


def is_valid_token(token, ad, user):
    try:
        return signer.unsign(token, max_age=TOKEN_AGE) == f"{ad.pk}-{user.pk}"
    except BadSignature:
        return False


def count_view(ad, user, opened=False):
    """Counts a view, and with `opened` also that they opened the link.

    Opening counts as seeing too, so an ad never has more clicks than views.
    """
    view, _created = AdView.objects.get_or_create(ad=ad, user=user, day=timezone.localdate())
    if opened:
        AdView.objects.filter(pk=view.pk, opened_at=None).update(opened_at=timezone.now())
