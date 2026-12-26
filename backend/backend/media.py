"""Serves uploaded files during development. In production the web server does this."""

import re

from django.http import FileResponse, HttpResponse
from django.views.static import serve

CHUNK_SIZE = 64 * 1024


def serve_media(request, path, document_root):
    """Django's file view, plus the partial requests that browsers need to play videos.

    Safari doesn't play a video without them, and other browsers can't jump to a time.
    """
    response = serve(request, path, document_root=document_root)
    if not isinstance(response, FileResponse):
        return response  # Not modified

    response["Accept-Ranges"] = "bytes"
    size = int(response["Content-Length"])
    # Several ranges at once are allowed to be answered with the whole file
    match = re.fullmatch(r"bytes=(\d*)-(\d*)", request.headers.get("Range", ""))
    if not match or not any(match.groups()):
        return response

    first, last = match.groups()
    if first:
        start, end = int(first), min(int(last or size), size - 1)
    else:  # "-500" means the last 500 bytes
        start, end = max(size - int(last), 0), size - 1
    if start >= size or start > end:
        response.close()
        return HttpResponse(status=416, headers={"Content-Range": f"bytes */{size}"})

    file = response.file_to_stream
    file.seek(start)
    response.status_code = 206
    response["Content-Range"] = f"bytes {start}-{end}/{size}"
    response["Content-Length"] = end - start + 1
    response.streaming_content = read_part(file, end - start + 1)
    return response


def read_part(file, length):
    while length > 0 and (chunk := file.read(min(CHUNK_SIZE, length))):
        length -= len(chunk)
        yield chunk
