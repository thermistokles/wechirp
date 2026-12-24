import { useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';

const DELAY_MS = 300;

// Shown while the first page's code downloads (see routes/routes.jsx). The spinner waits a moment
// before appearing, so a fast load doesn't flash it.
export default function PageFallback({ fullScreen = false }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: fullScreen ? 'center' : 'flex-start',
        minHeight: fullScreen ? '100dvh' : 0,
        py: fullScreen ? 0 : 6,
      }}
    >
      {visible && <CircularProgress aria-label="Loading page" />}
    </Box>
  );
}
