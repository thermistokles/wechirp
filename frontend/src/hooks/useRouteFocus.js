import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

// Shared by every layout. The first page load keeps the browser's normal focus.
let previousPathname = null;
// A page whose heading should get focus but hasn't yet. Kept outside the effect so that
// when React's StrictMode runs the effect twice, the second run still does the work.
let pendingPathname = null;

const HEADING_WAIT_MS = 5000;

// After moving to another page, puts the keyboard and screen reader focus on its main
// heading, as a full page load would. Without this, focus stays on the link that was
// clicked (or is lost), and screen readers don't notice the page changed.
export function useRouteFocus() {
  const { pathname } = useLocation();

  useEffect(() => {
    if (previousPathname !== null && previousPathname !== pathname) {
      pendingPathname = pathname;
    }
    previousPathname = pathname;
    if (pendingPathname !== pathname) return;

    const focusHeading = () => {
      const heading = document.querySelector('main h1');
      if (!heading) return false;
      heading.setAttribute('tabindex', '-1');
      heading.focus({ preventScroll: true });
      pendingPathname = null;
      return true;
    };
    if (focusHeading()) return;

    // Pages load their code on first visit (see routes/routes.jsx), so the heading may only
    // appear after a loading spinner: wait for it, but not forever
    const observer = new MutationObserver(() => {
      if (focusHeading()) observer.disconnect();
    });
    observer.observe(document.body, { childList: true, subtree: true });
    const timer = setTimeout(() => observer.disconnect(), HEADING_WAIT_MS);
    return () => {
      observer.disconnect();
      clearTimeout(timer);
    };
  }, [pathname]);
}
