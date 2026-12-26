"""Checks uploaded videos and converts them with ffmpeg. Slow: only the worker should do it."""

import json
import subprocess
from pathlib import Path
from typing import NamedTuple

MAX_UPLOAD_BYTES = 50 * 1024 * 1024
MAX_SECONDS = 180
# 4K, in either direction
MAX_SOURCE_SIDE = 4096
# Pixels on the longest side after converting (720p)
MAX_SIDE = 1280
TIMEOUT = 10 * 60

# HDR videos, e.g. from iPhones, look grey on normal screens unless their colours are converted
HDR_TRANSFERS = ("arib-std-b67", "smpte2084")
HDR_TO_SDR = (
    "zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,"
    "tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv"
)


class VideoError(Exception):
    """Says, in words for the user, why a video can't be used."""


class ConvertedVideo(NamedTuple):
    video: Path
    poster: Path
    width: int
    height: int
    duration: float


def get_container(upload):
    """The ffmpeg name of a video file's format, or None if it isn't a video we accept.

    Read from the content, not from the file name or the request.
    """
    upload.seek(0)
    start = upload.read(12)
    upload.seek(0)
    if start[:4] == b"\x1a\x45\xdf\xa3":
        return "matroska"  # and WebM
    # HEIC and AVIF photos are built like MP4 files, but name their type here
    photo_types = (b"heic", b"heix", b"hevc", b"mif1", b"msf1", b"avif", b"avis")
    if start[4:8] == b"ftyp" and start[8:12] not in photo_types:
        return "mov"  # and MP4
    return None


def convert_video(source, folder):
    """Converts a video to an MP4 that every browser plays, and makes a preview picture.

    Leaves out the metadata, such as the place where it was filmed. Writes into folder.
    """
    with open(source, "rb") as file:
        container = get_container(file)
    if container is None:
        raise VideoError("Upload an MP4, MOV or WebM video.")
    # Naming the format stops ffmpeg from guessing it: some formats are lists of other
    # files or addresses, which a prepared upload could use to read them from this server
    source_options = ["-protocol_whitelist", "file", "-f", container]

    stream, duration = probe(source, source_options)
    # Some recorders don't write the duration; those are checked after converting
    if duration and duration > MAX_SECONDS:
        raise too_long()
    if max(stream["width"], stream["height"]) > MAX_SOURCE_SIDE:
        raise VideoError("This video's resolution is too high. The limit is 4K.")

    filters = [
        f"scale=w='min({MAX_SIDE},iw)':h='min({MAX_SIDE},ih)'"
        ":force_original_aspect_ratio=decrease:force_divisible_by=2"
    ]
    if stream.get("color_transfer") in HDR_TRANSFERS:
        filters.append(HDR_TO_SDR)
    filters.append("format=yuv420p")

    video = Path(folder) / "video.mp4"
    run([
        "ffmpeg", "-nostdin", "-v", "error", *source_options, "-i", str(source),
        # One second more than allowed, to notice videos that are too long
        "-t", str(MAX_SECONDS + 1),
        # The first real video (not a cover picture) and the first sound, if any
        "-map", "0:V:0", "-map", "0:a:0?",
        "-map_metadata", "-1", "-map_chapters", "-1",
        "-vf", ",".join(filters), "-fpsmax", "30",
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "23", "-threads", "4",
        "-c:a", "aac", "-b:a", "128k", "-ac", "2",
        # Puts the index first, so playing starts before the whole file is loaded
        "-movflags", "+faststart",
        str(video),
    ])

    stream, duration = probe(video, [])
    if not duration:
        raise unreadable()
    if duration > MAX_SECONDS + 0.5:
        raise too_long()

    poster = Path(folder) / "poster.webp"
    # "thumbnail" picks a typical picture from the start, rather than a black first one
    run([
        "ffmpeg", "-nostdin", "-v", "error", "-i", str(video),
        "-vf", "thumbnail", "-frames:v", "1", "-c:v", "libwebp", "-quality", "80", str(poster),
    ])
    return ConvertedVideo(video, poster, stream["width"], stream["height"], duration)


def probe(path, options):
    """The first video stream's details, and the duration in seconds (None if unknown)."""
    output = run([
        "ffprobe", "-v", "error", *options, "-select_streams", "V:0",
        "-show_entries", "stream=width,height,color_transfer:format=duration",
        "-of", "json", str(path),
    ])
    details = json.loads(output)
    if not details.get("streams") or not details["streams"][0].get("width"):
        raise unreadable()
    duration = details.get("format", {}).get("duration")
    return details["streams"][0], float(duration) if duration else None


def run(command):
    try:
        return subprocess.run(command, capture_output=True, check=True, timeout=TIMEOUT).stdout
    except subprocess.CalledProcessError as error:
        raise unreadable() from error
    except subprocess.TimeoutExpired as error:
        raise VideoError("Converting this video takes too long. Try a shorter one.") from error


def too_long():
    return VideoError(f"Videos can be at most {MAX_SECONDS // 60} minutes long.")


def unreadable():
    return VideoError("This video can't be read. It may be damaged.")
