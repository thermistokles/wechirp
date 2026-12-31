from django.db import transaction
from django.db.models.signals import post_delete
from django.dispatch import receiver

from .models import Media


@receiver(post_delete, sender=Media)
def delete_media_files(sender, instance, **kwargs):
    """Django keeps the files when a row is deleted, also when that happens through a post."""
    # After the commit, so a rollback doesn't leave a row without its file
    def delete_files():
        instance.file.delete(save=False)
        instance.poster.delete(save=False)

    transaction.on_commit(delete_files)
