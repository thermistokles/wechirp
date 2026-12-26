import logging
import shutil
import tempfile
from pathlib import Path

from celery import shared_task
from django.core.files import File
from django.core.management import call_command
from django.db import transaction

from backend.videos import VideoError, convert_video

from .models import Media

logger = logging.getLogger(__name__)


@shared_task
def process_video(media_id):
    """Replaces an uploaded video with the converted one, or marks it as failed."""
    media = Media.objects.filter(id=media_id, status=Media.Status.PROCESSING).first()
    if media is None:
        return  # Removed by the user, or this job ran twice

    with tempfile.TemporaryDirectory() as folder:
        try:
            # A copy, so this also works if the uploads move to e.g. S3
            source = Path(folder) / "original"
            with media.file.open("rb") as upload, open(source, "wb") as copy:
                shutil.copyfileobj(upload, copy)
            result = convert_video(source, folder)
        except VideoError as error:
            logger.info("Video %s refused: %s", media_id, error, exc_info=error.__cause__)
            finish(media_id, status=Media.Status.FAILED, error=str(error))
        except Exception:
            finish(
                media_id, status=Media.Status.FAILED, error="Something went wrong with this video."
            )
            raise
        else:
            with open(result.video, "rb") as video, open(result.poster, "rb") as poster:
                finish(
                    media_id,
                    status=Media.Status.READY,
                    file=File(video, "video.mp4"),
                    poster=File(poster, "poster.webp"),
                    width=result.width,
                    height=result.height,
                    duration=result.duration,
                )


@transaction.atomic
def finish(media_id, **changes):
    """Saves the result and deletes the original, unless the user removed the video meanwhile."""
    media = (
        Media.objects.select_for_update()
        .filter(id=media_id, status=Media.Status.PROCESSING)
        .first()
    )
    if media is None:
        return
    storage, original = media.file.storage, media.file.name
    media.file = ""
    for name, value in changes.items():
        setattr(media, name, value)
    media.save()
    transaction.on_commit(lambda: storage.delete(original))


@shared_task
def delete_unused_media():
    call_command("delete_unused_media")
