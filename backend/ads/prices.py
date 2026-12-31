"""What ads cost: the more our users post about a company's topic, the cheaper its ads.

Prices are in dollars per 1,000 views. They are worked out again every week, but an ad keeps the
price it was created with. No real money is involved.
"""

import math
from datetime import timedelta
from decimal import Decimal

from django.db import transaction
from django.utils import timezone

from posts.models import Post

from .models import Company, Price
from .topics import WORDS, count_topics

# For a topic with an average share of the posts, and for companies without a topic
BASE_PRICE = Decimal("5.00")
MIN_PRICE = Decimal("2.50")
MAX_PRICE = Decimal("10.00")

# Only posts from the last days count
DAYS = 90
UPDATE_EVERY = timedelta(days=7)


def calculate_price(share):
    """The price for a topic with this share (0 to 1) of everything users post about.

    The square root makes prices change less than the shares: four times as popular is half the
    price.
    """
    if share <= 0:
        return MAX_PRICE
    average = 1 / len(WORDS)
    price = round(BASE_PRICE * Decimal(math.sqrt(average / share)), 2)
    return min(MAX_PRICE, max(MIN_PRICE, price))


def update_prices():
    """Counts the topics of the latest posts and saves a price for each company type."""
    contents = Post.objects.filter(
        deleted=False,
        user__deleted=False,
        user__is_active=True,
        created_at__gte=timezone.now() - timedelta(days=DAYS),
    ).values_list("content", flat=True)
    counts = count_topics(contents.iterator())
    total = counts.total()

    with transaction.atomic():
        for company_type in Company.Type:
            share = price = None
            if company_type in WORDS and total:
                share = counts[company_type] / total
                price = calculate_price(share)
            Price.objects.update_or_create(
                company_type=company_type,
                defaults={"share": share, "price": price or BASE_PRICE},
            )


def update_old_prices():
    """Updates the prices if that is a week ago. Returns whether it did."""
    latest = Price.objects.order_by("-updated_at").first()
    # An hour less, so the update doesn't move to a later hour each week
    if latest and timezone.now() - latest.updated_at < UPDATE_EVERY - timedelta(hours=1):
        return False
    update_prices()
    return True


def get_price(company_type):
    """The price for a new ad."""
    saved = Price.objects.filter(company_type=company_type).first()
    return saved.price if saved else BASE_PRICE
