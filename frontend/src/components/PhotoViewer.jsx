import { useRef, useState } from 'react';
import Box from '@mui/material/Box';
import Dialog from '@mui/material/Dialog';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import CloseIcon from '@mui/icons-material/Close';

import { photoLabel } from '../utils/media';

const SWIPE_DISTANCE = 50; // pixels

// The same in the light and dark theme, as they lie on a dark background or a photo
const buttonStyles = {
  position: 'absolute',
  color: '#fff',
  bgcolor: 'rgba(0, 0, 0, 0.6)',
  '&:hover': { bgcolor: 'rgba(60, 60, 60, 0.9)' },
};

// Shows a post's photos whole, one at a time, over the page. Move between them with the
// buttons, the arrow keys or by swiping; after the last one comes the first.
export default function PhotoViewer({ photos, initialIndex, onClose }) {
  const [index, setIndex] = useState(initialIndex);
  const touchStart = useRef(null);
  const several = photos.length > 1;
  const label = photoLabel(index, photos.length);

  const move = (step) => setIndex((current) => (current + step + photos.length) % photos.length);

  const handleKeyDown = (event) => {
    if (event.key === 'ArrowLeft') move(-1);
    if (event.key === 'ArrowRight') move(1);
  };

  const handleTouchStart = ({ touches }) => {
    // Not while zooming in with two fingers, or moving around in a zoomed photo
    const isSwipe = touches.length === 1 && !(window.visualViewport?.scale > 1);
    touchStart.current = isSwipe ? { x: touches[0].clientX, y: touches[0].clientY } : null;
  };

  const handleTouchEnd = ({ changedTouches }) => {
    if (!touchStart.current) return;
    const x = changedTouches[0].clientX - touchStart.current.x;
    const y = changedTouches[0].clientY - touchStart.current.y;
    touchStart.current = null;
    if (Math.abs(x) > SWIPE_DISTANCE && Math.abs(x) > Math.abs(y)) move(x < 0 ? 1 : -1);
  };

  return (
    <Dialog
      open
      fullScreen
      onClose={onClose}
      onKeyDown={several ? handleKeyDown : undefined}
      slotProps={{
        paper: {
          'aria-label': label,
          sx: { bgcolor: 'rgba(0, 0, 0, 0.9)', backgroundImage: 'none' },
        },
      }}
    >
      <Box
        data-testid="photo-viewer-background"
        // Only beside the photo, not on it
        onClick={(event) => event.target === event.currentTarget && onClose()}
        onTouchStart={several ? handleTouchStart : undefined}
        onTouchEnd={several ? handleTouchEnd : undefined}
        sx={{
          flexGrow: 1,
          minHeight: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Box
          component="img"
          src={photos[index].url}
          alt={label}
          sx={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
        />
      </Box>

      <IconButton aria-label="Close" onClick={onClose} sx={{ ...buttonStyles, top: 12, left: 12 }}>
        <CloseIcon />
      </IconButton>
      {several && (
        <>
          <IconButton
            aria-label="Previous photo"
            onClick={() => move(-1)}
            sx={{ ...buttonStyles, left: 12, top: 'calc(50% - 20px)' }}
          >
            <ChevronLeftIcon />
          </IconButton>
          <IconButton
            aria-label="Next photo"
            onClick={() => move(1)}
            sx={{ ...buttonStyles, right: 12, top: 'calc(50% - 20px)' }}
          >
            <ChevronRightIcon />
          </IconButton>
          <Typography
            role="status"
            variant="body2"
            sx={{
              position: 'absolute',
              bottom: 16,
              left: '50%',
              transform: 'translateX(-50%)',
              px: 1.5,
              py: 0.25,
              borderRadius: 1,
              color: '#fff',
              bgcolor: 'rgba(0, 0, 0, 0.6)',
            }}
          >
            {index + 1} of {photos.length}
          </Typography>
        </>
      )}
    </Dialog>
  );
}
