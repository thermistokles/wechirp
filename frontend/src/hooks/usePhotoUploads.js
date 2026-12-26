import { useEffect, useRef, useState } from 'react';

import { getErrorMessage } from '../api/errors';
import { deletePhoto, uploadPhoto } from '../api/media';
import { notify } from '../notifications/notify';
import { getPhotoProblem, MAX_PHOTOS } from '../utils/photos';

let nextKey = 1;

// The photos of a post that's being written. Each is uploaded as soon as it's added, so
// posting is quick and a failed upload can be tried again without losing the text.
// photos: [{ key, file, previewUrl, status: 'uploading' | 'done' | 'error', progress, id, altText, error }]
export function usePhotoUploads() {
  const [photos, setPhotos] = useState([]);
  // key => { controller, previewUrl }, to stop uploads and free the previews
  const resources = useRef(new Map());

  const change = (key, changes) =>
    setPhotos((current) =>
      current.map((photo) => (photo.key === key ? { ...photo, ...changes } : photo)),
    );

  const release = (key) => {
    const resource = resources.current.get(key);
    if (!resource) return;
    resource.controller.abort();
    URL.revokeObjectURL(resource.previewUrl);
    resources.current.delete(key);
  };

  // Leaving the page. The server deletes uploads that are never posted.
  useEffect(() => {
    const { current } = resources;
    return () => [...current.keys()].forEach(release);
  }, []);

  const upload = async ({ key, file }) => {
    const { signal } = resources.current.get(key).controller;
    try {
      const { id } = await uploadPhoto(file, {
        signal,
        onProgress: (progress) => change(key, { progress }),
      });
      // Removed just as the upload finished
      if (signal.aborted) deletePhoto(id).catch(() => {});
      else change(key, { status: 'done', id });
    } catch (error) {
      if (!signal.aborted) change(key, { status: 'error', error: getErrorMessage(error) });
    }
  };

  const addFiles = (files) => {
    const valid = files.filter((file) => {
      const problem = getPhotoProblem(file);
      if (problem) notify(problem);
      return !problem;
    });
    const room = MAX_PHOTOS - photos.length;
    if (valid.length > room) notify(`A post can have at most ${MAX_PHOTOS} photos.`);

    const added = valid.slice(0, room).map((file) => {
      const key = nextKey++;
      const previewUrl = URL.createObjectURL(file);
      resources.current.set(key, { controller: new AbortController(), previewUrl });
      return { key, file, previewUrl, status: 'uploading', progress: 0, altText: '' };
    });
    if (added.length === 0) return;
    setPhotos((current) => [...current, ...added]);
    added.forEach(upload);
  };

  const retry = (photo) => {
    change(photo.key, { status: 'uploading', progress: 0, error: undefined });
    upload(photo);
  };

  const remove = ({ key, id }) => {
    release(key);
    setPhotos((current) => current.filter((photo) => photo.key !== key));
    // If this fails, the server's clean-up deletes it later
    if (id) deletePhoto(id).catch(() => {});
  };

  const setAltText = (key, altText) => change(key, { altText });

  // After posting: the uploads now belong to the post
  const clear = () => {
    photos.forEach(({ key }) => release(key));
    setPhotos([]);
  };

  return { photos, addFiles, retry, remove, setAltText, clear };
}
