from datetime import timedelta

from django.core.management.base import BaseCommand
from django.utils import timezone

from posts.uploads import get_unused_uploads


class Command(BaseCommand):
    help = "Deletes uploads that were never used in a post or ad, with their files."

    def add_arguments(self, parser):
        parser.add_argument(
            "--hours", type=int, default=24, help="Only uploads older than this (default: 24)"
        )

    def handle(self, *args, **options):
        before = timezone.now() - timedelta(hours=options["hours"])
        _, deleted = get_unused_uploads().filter(created_at__lt=before).delete()
        self.stdout.write(f"Deleted {deleted.get('posts.Media', 0)} unused uploads.")
