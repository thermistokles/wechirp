import api from '../utils/api';

const fileForm = (file) => {
  const form = new FormData();
  form.append('file', file);
  return form;
};

// Uploads a photo or video to put in a new post:
// { id, kind, status, error, url, poster, width, height, duration }.
// A photo is "ready" at once; a video is "processing" until the server has converted it.
// onProgress(percent): called while it's being sent.
export const uploadMedia = (file, { onProgress, signal } = {}) =>
  api
    .post('/media', fileForm(file), {
      signal,
      onUploadProgress: ({ progress = 0 }) => onProgress?.(Math.round(progress * 100)),
    })
    .then((res) => res.data);

// The current state of an upload that isn't in a post yet
export const getMedia = (id, { signal } = {}) =>
  api.get(`/media/${id}`, { signal }).then((res) => res.data);

// Only for uploads that aren't in a post yet
export const deleteMedia = (id) => api.delete(`/media/${id}`);

// Both return the account, like updateCurrentUser
export const uploadAvatar = (file) =>
  api.put('/user/me/avatar/', fileForm(file)).then((res) => res.data);

export const deleteAvatar = () => api.delete('/user/me/avatar/').then((res) => res.data);
