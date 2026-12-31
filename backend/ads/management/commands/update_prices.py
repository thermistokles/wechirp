from django.core.management.base import BaseCommand

from ads.models import Price
from ads.prices import update_prices


class Command(BaseCommand):
    help = (
        "Works out the ad prices from what users posted about in the last 90 days. The worker "
        "does this every week. Existing ads keep their price."
    )

    def handle(self, *args, **options):
        update_prices()
        for price in Price.objects.order_by("price", "-share"):
            share = "no topic" if price.share is None else f"{price.share:.1%} of the topics"
            self.stdout.write(f"{price.get_company_type_display()}: ${price.price} ({share})")
