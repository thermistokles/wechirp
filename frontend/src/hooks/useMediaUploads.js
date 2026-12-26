import { useEffect, useRef, useState } from 'react';

import { getErrorMessage } from '../api/errors';
import { deleteMedia, getMedia, uploadMedia } from '../api/media';
import { notify } from '../notifications/notify';
import { getMediaProblem, isVideo, MAX_PHOTOS } from '../utils/media';

const POLL_INTERVAL = 1500;
// The server gives up on a video after 10 minutes, but it can also wait for other videos
const MAX_PROCESSING_TIME = 15 * 60 * 1000;

let nextKey = 1;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// The photos (up to 4) or video of a post that's being written. Each is uploaded as soon as
// it's added, so posting is quick and a failed upload can be tried again without losing the
// text. items: [{ key, file, kind: 'image' | 'video', previewUrl, poster, progress, id,
// error, status: 'uploading' | 'processing' | 'done' | 'error' }]
export function useMediaUploads() {
  const [items, setItems] = useState([]);
  // key => { controller, previewUrl }, to stop uploads and free the previews
  const resources = useRef(new Map());

  const change = (key, changes) =>
    setItems((current) =>
      current.map((item) => (item.key === key ? { ...item, ...changes } : item)),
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

  // Asks the server again and again until a video is converted
  const waitUntilProcessed = async (upload, signal) => {
    const giveUpAt = Date.now() + MAX_PROCESSING_TIME;
    let media = upload;
    while (media.status === 'processing' && !signal.aborted) {
      if (Date.now() > giveUpAt) return { status: 'failed', error: 'This video takes too long.' };
      await wait(POLL_INTERVAL);
      if (signal.aborted) break;
      try {
        media = await getMedia(upload.id, { signal });
      } catch (error) {
        // Without a connection for a moment: ask again. Other errors won't go away.
        if (error.response && error.response.status < 500) throw error;
      }
    }
    return media;
  };

  const upload = async ({ key, file }) => {
    const { signal } = resources.current.get(key).controller;
    let id;
    try {
      const uploaded = await uploadMedia(file, {
        signal,
        onProgress: (progress) => change(key, { progress }),
      });
      id = uploaded.id;
      if (uploaded.status === 'processing') change(key, { status: 'processing' });
      const media = await waitUntilProcessed(uploaded, signal);

      if (!signal.aborted && media.status !== 'failed') {
        change(key, { status: 'done', id, poster: media.poster });
        return;
      }
      if (!signal.aborted) change(key, { status: 'error', error: media.error });
    } catch (error) {
      if (!signal.aborted) change(key, { status: 'error', error: getErrorMessage(error) });
    }
    // Failed, or removed meanwhile. If this fails too, the server's clean-up deletes it later.
    if (id) deleteMedia(id).catch(() => {});
  };

  const addFiles = (files) => {
    const accepted = [];
    let tooMany = false;
    for (const file of files) {
      const problem = getMediaProblem(file);
      const all = [...items.map((item) => item.file), ...accepted];
      if (problem) notify(problem);
      else if (isVideo(file) ? all.length > 0 : all.length >= MAX_PHOTOS || all.some(isVideo)) {
        tooMany = true;
      } else accepted.push(file);
    }
    if (tooMany) notify(`A post can have up to ${MAX_PHOTOS} photos or 1 video.`);
    if (accepted.length === 0) return;

    const added = accepted.map((file) => {
      const key = nextKey++;
      const previewUrl = URL.createObjectURL(file);
      resources.current.set(key, { controller: new AbortController(), previewUrl });
      const kind = isVideo(file) ? 'video' : 'image';
      return { key, file, kind, previewUrl, status: 'uploading', progress: 0 };
    });
    setItems((current) => [...current, ...added]);
    added.forEach(upload);
  };

  const retry = (item) => {
    change(item.key, { status: 'uploading', progress: 0, error: undefined });
    upload(item);
  };

  const remove = ({ key, id }) => {
    release(key);
    setItems((current) => current.filter((item) => item.key !== key));
    // Uploads without an id yet are deleted by upload(), once it notices
    if (id) deleteMedia(id).catch(() => {});
  };

  // After posting: the uploads now belong to the post
  const clear = () => {
    items.forEach(({ key }) => release(key));
    setItems([]);
  };

  const isFull = items.length >= MAX_PHOTOS || items.some((item) => item.kind === 'video');

  return { items, isFull, addFiles, retry, remove, clear };
}
