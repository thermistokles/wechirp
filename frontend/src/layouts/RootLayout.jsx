import { useEffect, useState } from 'react';
import { Outlet, useNavigation } from 'react-router-dom';
import LinearProgress from '@mui/material/LinearProgress';

const DELAY_MS = 200;

// Around every page. When a link opens a page whose code isn't downloaded yet, the
// current page stays on screen until it's ready: a thin bar at the top shows that
// something is happening (after a moment, so quick loads don't flash it).
export default function RootLayout() {
  const loading = useNavigation().state === 'loading';
  const [showBar, setShowBar] = useState(false);

  useEffect(() => {
    if (!loading) return;
    const timer = setTimeout(() => setShowBar(true), DELAY_MS);
    return () => {
      clearTimeout(timer);
      setShowBar(false);
    };
  }, [loading]);

  return (
    <>
      {showBar && (
        <LinearProgress
          aria-label="Loading page"
          sx={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 'tooltip', height: 3 }}
        />
      )}
      <Outlet />
    </>
  );
}
