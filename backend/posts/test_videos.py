import shutil
import subprocess
import tempfile
from io import BytesIO
from pathlib import Path
from unittest import mock, skipUnless

from django.conf import settings
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import RequestFactory, SimpleTestCase, TestCase
from kombu.exceptions import OperationalError
from PIL import Image
from rest_framework.test import APITestCase

from backend.media import serve_media
from backend.testing import TemporaryMediaMixin, make_photo
from backend.videos import ConvertedVideo, VideoError, convert_video, get_container
from users.models import User

from .models import Media, Post
from .tasks import process_video

# Looks like a video from the outside: enough for everything but converting it
FAKE_VIDEO = b"\0\0\0\x18ftypmp42" + b"\0" * 100


def fake_video():
    return SimpleUploadedFile("clip.mp4", FAKE_VIDEO)


def fake_convert(source, folder):
    video, poster = Path(folder) / "video.mp4", Path(folder) / "poster.webp"
    video.write_bytes(b"converted")
    poster.write_bytes(b"poster")
    return ConvertedVideo(video, poster, 1280, 720, 12.5)


class VideoUploadTests(TemporaryMediaMixin, APITestCase):
    def setUp(self):
        super().setUp()
        self.author = User.objects.create_user(username="author", password="pass")
        self.client.force_authenticate(self.author)
        patcher = mock.patch("posts.views.process_video.delay")
        self.delay = patcher.start()
        self.addCleanup(patcher.stop)

    def upload(self, file=None):
        return self.client.post("/api/media", {"file": file or fake_video()})

    def process(self, media_id, convert=fake_convert):
        with mock.patch("posts.tasks.convert_video", convert):
            with self.captureOnCommitCallbacks(execute=True):
                process_video(media_id)

    def post(self, *ids):
        media = [{"id": media_id} for media_id in ids]
        return self.client.post("/api/post", {"media": media}, format="json")

    def stored_files(self):
        return [path for path in Path(self.media_root).rglob("*") if path.is_file()]

    def test_upload_is_sent_to_the_worker(self):
        response = self.upload()

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["kind"], "video")
        self.assertEqual(response.data["status"], "processing")
        # The original can contain the place where it was filmed
        self.assertIsNone(response.data["url"])
        self.delay.assert_called_once_with(response.data["id"])

    def test_video_becomes_ready_and_can_be_posted(self):
        media_id = self.upload().data["id"]
        self.assertEqual(self.post(media_id).status_code, 400)

        self.process(media_id)

        data = self.client.get(f"/api/media/{media_id}").data
        self.assertEqual((data["status"], data["duration"]), ("ready", 12.5))
        self.assertRegex(data["url"], r"^http://testserver/media/posts/\w{32}\.mp4$")
        self.assertRegex(data["poster"], r"^http://testserver/media/posts/\w{32}\.webp$")
        # The original is gone
        self.assertEqual({path.suffix for path in self.stored_files()}, {".mp4", ".webp"})
        response = self.post(media_id)
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["media"][0]["kind"], "video")

    def test_refused_video(self):
        media_id = self.upload().data["id"]

        self.process(media_id, mock.Mock(side_effect=VideoError("Too long.")))

        data = self.client.get(f"/api/media/{media_id}").data
        self.assertEqual((data["status"], data["error"]), ("failed", "Too long."))
        self.assertEqual(self.stored_files(), [])
        self.assertEqual(self.post(media_id).status_code, 400)

    def test_unexpected_error_does_not_leave_it_processing(self):
        media_id = self.upload().data["id"]

        with self.assertRaises(RuntimeError):
            self.process(media_id, mock.Mock(side_effect=RuntimeError))

        self.assertEqual(Media.objects.get(id=media_id).status, "failed")

    def test_removed_while_converting(self):
        media_id = self.upload().data["id"]

        def convert(source, folder):
            self.client.delete(f"/api/media/{media_id}")
            return fake_convert(source, folder)

        self.process(media_id, convert)

        self.assertFalse(Media.objects.exists())
        self.assertEqual(self.stored_files(), [])

    def test_running_twice_does_nothing(self):
        media_id = self.upload().data["id"]
        self.process(media_id)
        convert = mock.Mock()

        self.process(media_id, convert)

        convert.assert_not_called()

    def test_video_is_not_combined_with_photos(self):
        video, photo = self.upload().data["id"], self.upload(make_photo()).data["id"]
        self.process(video)

        self.assertEqual(self.post(photo, video).status_code, 400)
        self.assertFalse(Post.objects.exists())

    def test_size_limit(self):
        with mock.patch("posts.serializers.MAX_VIDEO_BYTES", 50):
            self.assertEqual(self.upload().status_code, 400)

    def test_limit_of_videos_being_converted(self):
        for _ in range(3):
            self.assertEqual(self.upload().status_code, 201)

        self.assertEqual(self.upload().status_code, 400)
        self.assertEqual(self.upload(make_photo()).status_code, 201)

    def test_queue_not_available(self):
        self.delay.side_effect = OperationalError

        with self.assertLogs("posts.views", "ERROR"), self.captureOnCommitCallbacks(execute=True):
            response = self.upload()

        self.assertEqual(response.status_code, 503)
        self.assertFalse(Media.objects.exists())
        self.assertEqual(self.stored_files(), [])

    def test_someone_elses_upload_is_hidden(self):
        media_id = self.upload().data["id"]
        self.client.force_authenticate(User.objects.create_user(username="other"))

        self.assertEqual(self.client.get(f"/api/media/{media_id}").status_code, 404)


class ContainerTests(SimpleTestCase):
    def test_get_container(self):
        for start, expected in {
            FAKE_VIDEO: "mov",
            b"\0\0\0\x14ftypqt  ": "mov",
            b"\x1a\x45\xdf\xa3" + b"\0" * 20: "matroska",
            b"\0\0\0\x18ftypheic": None,
            b"#EXTM3U\nfile:///etc/passwd": None,
            b"": None,
        }.items():
            with self.subTest(start[:12]):
                self.assertEqual(get_container(BytesIO(start)), expected)


@skipUnless(shutil.which("ffmpeg"), "needs ffmpeg")
class ConvertVideoTests(SimpleTestCase):
    def setUp(self):
        self.folder = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.folder)

    def make_video(self, *options, name="source.mp4", size="640x360", seconds=1):
        source = self.folder / name
        subprocess.run(
            [
                "ffmpeg", "-v", "error",
                "-f", "lavfi", "-i", f"testsrc=size={size}:rate=10:duration={seconds}",
                "-f", "lavfi", "-i", f"sine=duration={seconds}",
                *options, str(source),
            ],
            check=True,
        )
        return source

    def probe(self, path):
        return subprocess.run(
            ["ffprobe", "-v", "error", "-show_streams", "-show_format", str(path)],
            capture_output=True, text=True, check=True,
        ).stdout

    def test_converts_common_formats(self):
        for name, options in {
            "h264.mp4": ["-c:v", "libx264"],
            "hevc.mov": ["-c:v", "libx265", "-x265-params", "log-level=none", "-tag:v", "hvc1"],
            "vp9.webm": ["-c:v", "libvpx-vp9", "-deadline", "realtime"],
            "silent.mp4": ["-an"],
            # Like a recording that doesn't say how long it is
            "live.webm": ["-c:v", "libvpx", "-live", "1", "-f", "webm"],
        }.items():
            with self.subTest(name):
                result = convert_video(self.make_video(*options, name=name), self.folder)

                details = self.probe(result.video)
                self.assertIn("codec_name=h264", details)
                self.assertIn("pix_fmt=yuv420p", details)
                self.assertEqual("codec_name=aac" in details, name != "silent.mp4")
                self.assertEqual((result.width, result.height), (640, 360))
                self.assertAlmostEqual(result.duration, 1, delta=0.2)
                self.assertEqual(Image.open(result.poster).size, (640, 360))
                result.video.unlink()
                result.poster.unlink()

    def test_large_video_is_shrunk_and_metadata_removed(self):
        source = self.make_video(
            "-metadata", "location=+51.5-000.1/", "-metadata", "title=secret",
            "-movflags", "use_metadata_tags", size="1080x1920",
        )
        self.assertIn("+51.5", self.probe(source))

        result = convert_video(source, self.folder)

        self.assertEqual((result.width, result.height), (720, 1280))
        details = self.probe(result.video)
        self.assertNotIn("+51.5", details)
        self.assertNotIn("secret", details)

    def test_sideways_video_is_turned(self):
        source = self.make_video(name="flat.mp4")
        turned = self.folder / "turned.mp4"
        subprocess.run(
            ["ffmpeg", "-v", "error", "-display_rotation", "90", "-i", str(source),
             "-c", "copy", str(turned)],
            check=True,
        )

        result = convert_video(turned, self.folder)

        self.assertEqual((result.width, result.height), (360, 640))

    def test_hdr_video(self):
        source = self.make_video(
            "-c:v", "libx265", "-pix_fmt", "yuv420p10le", "-x265-params",
            "log-level=none:colorprim=bt2020:transfer=arib-std-b67:colormatrix=bt2020nc",
            "-color_primaries", "bt2020", "-color_trc", "arib-std-b67", "-colorspace", "bt2020nc",
        )
        self.assertIn("color_transfer=arib-std-b67", self.probe(source))

        details = self.probe(convert_video(source, self.folder).video)

        self.assertIn("pix_fmt=yuv420p\n", details)
        self.assertIn("color_transfer=bt709", details)

    def test_too_long(self):
        with mock.patch("backend.videos.MAX_SECONDS", 1):
            for name, options in {
                "long.mp4": ["-c:v", "libx264"],
                "live.webm": ["-c:v", "libvpx", "-live", "1", "-f", "webm"],
            }.items():
                source = self.make_video(*options, name=name, seconds=4)
                with self.subTest(name), self.assertRaisesRegex(VideoError, "minutes long"):
                    convert_video(source, self.folder)

    def test_unreadable_files(self):
        sound = self.folder / "sound.mp4"
        subprocess.run(
            ["ffmpeg", "-v", "error", "-f", "lavfi", "-i", "sine=duration=1", str(sound)],
            check=True,
        )
        damaged = self.folder / "damaged.mp4"
        damaged.write_bytes(FAKE_VIDEO)
        for source in (sound, damaged):
            with self.subTest(source.name), self.assertRaisesRegex(VideoError, "can't be read"):
                convert_video(source, self.folder)


class ServeMediaTests(TemporaryMediaMixin, TestCase):
    def setUp(self):
        super().setUp()
        self.content = bytes(range(256)) * 1000
        (Path(self.media_root) / "clip.mp4").write_bytes(self.content)

    def get(self, range_header=None):
        headers = {"HTTP_RANGE": range_header} if range_header else {}
        request = RequestFactory().get("/media/clip.mp4", **headers)
        return serve_media(request, "clip.mp4", document_root=settings.MEDIA_ROOT)

    def test_whole_file(self):
        response = self.get()

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response["Accept-Ranges"], "bytes")
        self.assertEqual(b"".join(response), self.content)

    def test_parts(self):
        size = len(self.content)
        for header, start, end in (
            ("bytes=0-1", 0, 1),
            ("bytes=1000-", 1000, size - 1),
            ("bytes=100-99999999", 100, size - 1),
            ("bytes=-10", size - 10, size - 1),
        ):
            with self.subTest(header):
                response = self.get(header)

                self.assertEqual(response.status_code, 206)
                self.assertEqual(response["Content-Range"], f"bytes {start}-{end}/{size}")
                self.assertEqual(response["Content-Length"], str(end - start + 1))
                self.assertEqual(b"".join(response), self.content[start:end + 1])

    def test_part_after_the_end(self):
        self.assertEqual(self.get("bytes=99999999-").status_code, 416)
