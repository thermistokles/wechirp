import { useEffect } from 'react';

const APP_NAME = 'WeChirp';

// Sets the browser tab title, e.g. "Settings · WeChirp". Screen readers announce it too.
export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · ${APP_NAME}` : APP_NAME;
  }, [title]);
}
