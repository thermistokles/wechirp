// What the backend accepts (backend/backend/images.py and videos.py, posts/serializers.py)
export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const VIDEO_TYPES = ['video/mp4', 'video/quicktime', 'video/webm'];
export const MAX_PHOTO_MB = 10;
export const MAX_VIDEO_MB = 50;
export const MAX_PHOTOS = 4;

export const isVideo = (file) => VIDEO_TYPES.includes(file.type);

const isOver = (file, megabytes) => file.size > megabytes * 1024 * 1024;

// Why this file can't be uploaded, or undefined if it can. The server checks it again.
export function getPhotoProblem(file) {
  if (!PHOTO_TYPES.includes(file.type)) return 'Choose a JPEG, PNG or WebP photo.';
  if (isOver(file, MAX_PHOTO_MB)) return `Photos can be at most ${MAX_PHOTO_MB} MB.`;
  return undefined;
}

export function getMediaProblem(file) {
  if (isVideo(file)) {
    return isOver(file, MAX_VIDEO_MB) ? `Videos can be at most ${MAX_VIDEO_MB} MB.` : undefined;
  }
  if (!PHOTO_TYPES.includes(file.type)) {
    return 'Choose a JPEG, PNG or WebP photo, or an MP4, MOV or WebM video.';
  }
  return getPhotoProblem(file);
}

// What screen readers call a photo in a post
export const photoLabel = (index, count) =>
  count === 1 ? 'Photo' : `Photo ${index + 1} of ${count}`;
