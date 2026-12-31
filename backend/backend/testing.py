"""Photos for tests. The tests that use them store files in a temporary folder."""

import shutil
import tempfile
from io import BytesIO

from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from PIL import Image

# For override_settings(CACHES=...) in tests of the feeds, so they don't need Redis
LOCAL_CACHES = {
    name: {"BACKEND": "django.core.cache.backends.locmem.LocMemCache", "LOCATION": name}
    for name in ("default", "feeds")
}


def make_photo(size=(60, 40), format="JPEG", mode="RGB", name="photo.jpg", **options):
    output = BytesIO()
    Image.new(mode, size, "red").save(output, format, **options)
    return SimpleUploadedFile(name, output.getvalue())


class TemporaryMediaMixin:
    """Keeps uploads out of the real media folder, and starts each test with no rate limit used."""

    def setUp(self):
        self.media_root = tempfile.mkdtemp()
        self.addCleanup(shutil.rmtree, self.media_root)
        settings = override_settings(MEDIA_ROOT=self.media_root)
        settings.enable()
        self.addCleanup(settings.disable)
        cache.clear()
        super().setUp()
