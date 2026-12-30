from django.core.management.base import BaseCommand

from recommendations.similar_posts import update_similar_posts


class Command(BaseCommand):
    help = (
        "Works out which posts are liked by the same people, for the \"For you\" feed. "
        "The worker does this every hour. Only reads the database; saves the result in Redis."
    )

    def handle(self, *args, **options):
        self.stdout.write(f"Saved the similar posts of {update_similar_posts()} posts.")
