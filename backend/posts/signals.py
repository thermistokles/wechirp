from django.db import transaction
from django.db.models.signals import post_delete
from django.dispatch import receiver

from .models import Media


@receiver(post_delete, sender=Media)
def delete_file(sender, instance, **kwargs):
    """Django keeps a file when its row is deleted, also when that happens through a post."""
    # After the commit, so a rollback doesn't leave a row without its file
    transaction.on_commit(lambda: instance.file.delete(save=False))
