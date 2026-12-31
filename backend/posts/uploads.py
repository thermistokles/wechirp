"""Uploads that wait to be used, in a post or in something of another app, such as an ad."""

from rest_framework import serializers

from .models import Media

MAX_PHOTOS = 4


def get_unused_uploads():
    """Uploads that nothing uses yet.

    Other apps can use uploads with a model that points at Media. Those are found through
    Django's list of relations, because this app doesn't import from them.
    """
    unused = Media.objects.filter(post__isnull=True)
    for relation in Media._meta.related_objects:
        unused = unused.filter(**{f"{relation.name}__isnull": True})
    return unused


def claim_uploads(owner, ids):
    """The uploads with these ids, in this order, for something new of `owner`.

    Only their own that are ready and not used yet. They stay locked until the end of the
    transaction, so two requests at once can't both take the same one.
    """
    uploads = Media.objects.select_for_update().in_bulk(ids)
    # Asked after locking, so it includes what another request has just used
    unused = set(get_unused_uploads().filter(id__in=ids).values_list("id", flat=True))
    for media_id in ids:
        media = uploads.get(media_id)
        if (
            media is None
            or media_id not in unused
            or ids.count(media_id) > 1
            or media.owner_id != owner.id
            or media.status != Media.Status.READY
        ):
            raise serializers.ValidationError(
                {"media": ["A photo or video isn't available. Remove it and add it again."]}
            )
    return [uploads[media_id] for media_id in ids]


def check_combination(media):
    """Up to 4 photos, or 1 video."""
    if len(media) > MAX_PHOTOS:
        raise serializers.ValidationError({"media": [f"Use at most {MAX_PHOTOS} photos."]})
    if len(media) > 1 and any(item.kind == Media.Kind.VIDEO for item in media):
        raise serializers.ValidationError(
            {"media": ["A video can't be combined with photos or other videos."]}
        )
