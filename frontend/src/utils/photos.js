// What the backend accepts (backend/backend/images.py and posts/serializers.py)
export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_PHOTO_MB = 10;
export const MAX_PHOTOS = 4;
export const MAX_ALT_TEXT_LENGTH = 300;

// Why this file can't be uploaded, or undefined if it can. The server checks it again.
export function getPhotoProblem(file) {
  if (!PHOTO_TYPES.includes(file.type)) return 'Choose a JPEG, PNG or WebP photo.';
  if (file.size > MAX_PHOTO_MB * 1024 * 1024) return `Photos can be at most ${MAX_PHOTO_MB} MB.`;
  return undefined;
}
