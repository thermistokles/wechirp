"""How a company's ads do: views, clicks, likes and dollars spent per day."""

from collections import defaultdict
from datetime import timedelta

from django.db.models import Count
from django.db.models.functions import TruncDate
from django.utils import timezone

from .models import AdLike, AdView

NAMES = ("views", "clicks", "likes", "spent")


def get_results(company, days, ad=None):
    """The results of the last `days` days, today included. Days are in UTC, like AdView.day.

    Returns {"days": [{"day", "views", "clicks", "likes", "spent"}, ...],
    "promotions": [{"id", "views", "clicks", "likes", "spent"}, ...]}. The first are for one `ad`, or for
    all together, including deleted ones: those views happened too. The second are the totals
    of every ad that has any, whatever `ad` is, but without deleted ones.
    A like that was taken back doesn't count.
    """
    today = timezone.localdate()
    start = today - timedelta(days=days - 1)
    per_day = {start + timedelta(days=i): dict.fromkeys(NAMES, 0) for i in range(days)}
    per_ad = defaultdict(lambda: dict.fromkeys(NAMES, 0))

    views = (
        AdView.objects.filter(ad__company=company, day__range=(start, today))
        .values("ad_id", "ad__deleted", "ad__price", "day")
        .annotate(views=Count("id"), clicks=Count("opened_at"))
    )
    likes = (
        AdLike.objects.annotate(day=TruncDate("created_at"))
        .filter(ad__company=company, day__range=(start, today))
        .values("ad_id", "ad__deleted", "day")
        .annotate(likes=Count("id"))
    )
    for row in [*views, *likes]:
        if "views" in row:
            row["spent"] = row["views"] * row["ad__price"] / 1000
        for name in NAMES:
            number = row.get(name, 0)
            if ad is None or row["ad_id"] == ad.pk:
                per_day[row["day"]][name] += number
            if not row["ad__deleted"]:
                per_ad[row["ad_id"]][name] += number

    for numbers in [*per_day.values(), *per_ad.values()]:
        # Added up exactly, but sent as a number
        numbers["spent"] = float(numbers["spent"])

    return {
        "days": [{"day": day, **numbers} for day, numbers in per_day.items()],
        "promotions": [{"id": ad_id, **numbers} for ad_id, numbers in per_ad.items()],
    }
