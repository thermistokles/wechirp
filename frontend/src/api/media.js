import api from '../utils/api';

const fileForm = (file) => {
  const form = new FormData();
  form.append('file', file);
  return form;
};

// Uploads a photo to put in a new post: { id, kind, url, width, height, alt_text }.
// onProgress(percent): called while it's being sent.
export const uploadPhoto = (file, { onProgress, signal } = {}) =>
  api
    .post('/media', fileForm(file), {
      signal,
      onUploadProgress: ({ progress = 0 }) => onProgress?.(Math.round(progress * 100)),
    })
    .then((res) => res.data);

// Only for photos that aren't in a post yet
export const deletePhoto = (id) => api.delete(`/media/${id}`);

// Both return the account, like updateCurrentUser
export const uploadAvatar = (file) =>
  api.put('/user/me/avatar/', fileForm(file)).then((res) => res.data);

export const deleteAvatar = () => api.delete('/user/me/avatar/').then((res) => res.data);
