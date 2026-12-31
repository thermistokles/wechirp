"""Checks and prepares uploaded photos. Used by both apps (post photos, profile pictures)."""

from io import BytesIO
from typing import NamedTuple

from django.core.files.base import ContentFile
from PIL import Image, ImageOps, UnidentifiedImageError
from rest_framework.exceptions import ValidationError

MAX_UPLOAD_BYTES = 10 * 1024 * 1024
# A small file can hold a huge image, so limit the pixels before decoding them
MAX_PIXELS = 50_000_000
FORMATS = ("JPEG", "PNG", "WEBP")


class ProcessedImage(NamedTuple):
    file: ContentFile
    width: int
    height: int


def process_image(upload, max_size, square=False):
    """Returns the uploaded photo as a WebP of at most max_size pixels on each side.

    The type is read from the content, not from the file name or the request. Encoding
    the photo again leaves out its metadata, such as the place where it was taken.
    square: crops it to a max_size x max_size square around the middle.
    """
    if upload.size > MAX_UPLOAD_BYTES:
        raise ValidationError(f"Photos can be at most {MAX_UPLOAD_BYTES // 1024 // 1024} MB.")

    try:
        image = Image.open(upload, formats=FORMATS)
        if image.width * image.height > MAX_PIXELS:
            raise ValidationError("This photo has too many pixels.")
        if image.mode == "P":
            # Colours from a palette can't be blended, so shrinking would look rough
            image = image.convert("RGBA")
        if not square:
            # Before turning it, as shrinking while decoding a JPEG takes far less memory
            image.thumbnail((max_size, max_size))
        # Cameras store photos sideways with a note on how to turn them; the note is
        # left out below, so turn the photo itself
        image = ImageOps.exif_transpose(image)
        if square:
            image = ImageOps.fit(image, (max_size, max_size))

        # The colour profile only fits the pixels if they aren't converted from e.g. CMYK
        color_profile = image.info.get("icc_profile") if image.mode in ("RGB", "RGBA") else None
        image = image.convert("RGBA" if image.has_transparency_data else "RGB")

        output = BytesIO()
        image.save(
            output, "WEBP", quality=85, icc_profile=color_profile or b"", exif=b"", xmp=b""
        )
    except UnidentifiedImageError:
        raise ValidationError("Upload a JPEG, PNG or WebP photo.")
    except (OSError, SyntaxError, ValueError, Image.DecompressionBombError):
        raise ValidationError("This photo can't be read. It may be damaged.")

    return ProcessedImage(ContentFile(output.getvalue(), "photo.webp"), image.width, image.height)
