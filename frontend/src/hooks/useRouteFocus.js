import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

// Shared by every layout. The first page load keeps the browser's normal focus, and an
// effect that runs again for the same page (React's StrictMode does this) changes nothing.
let previousPathname = null;

// After moving to another page, puts the keyboard and screen reader focus on its main
// heading, as a full page load would. Without this, focus stays on the link that was
// clicked (or is lost), and screen readers don't notice the page changed.
export function useRouteFocus() {
  const { pathname } = useLocation();

  useEffect(() => {
    const isNewPage = previousPathname !== null && previousPathname !== pathname;
    previousPathname = pathname;
    if (!isNewPage) return;

    const heading = document.querySelector('main h1');
    if (heading) {
      heading.setAttribute('tabindex', '-1');
      heading.focus({ preventScroll: true });
    }
  }, [pathname]);
}
