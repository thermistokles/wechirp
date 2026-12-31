import { useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Box from '@mui/material/Box';

import PhotoViewer from './PhotoViewer';
import { photoLabel } from '../utils/media';

// Posts can be as wide as the screen: this keeps photos and videos from getting taller than it
const MAX_HEIGHT = 640;

// The widest that media of this shape (width / height) can be within MAX_HEIGHT
const maxWidthFor = (ratio) => Math.round(MAX_HEIGHT * ratio);

// The photos (1 to 4) or video under a post's text
export default function PostMedia({ media }) {
  if (media[0].kind === 'video') return <PostVideo video={media[0]} />;
  return <PostPhotos photos={media} />;
}

function PostVideo({ video }) {
  // The video's own shape, so nothing moves when it loads; very tall ones get bars
  const ratio = Math.max(video.width / video.height, 0.8);
  return (
    <Box
      component="video"
      controls
      playsInline
      // Downloads nothing but the preview picture until it's played
      preload="none"
      poster={video.poster}
      src={video.url}
      aria-label="Video"
      sx={{
        display: 'block',
        width: '100%',
        mt: 1,
        borderRadius: 1,
        bgcolor: '#000',
        aspectRatio: ratio,
        maxWidth: maxWidthFor(ratio),
      }}
    />
  );
}

// A click opens the whole photo in a viewer. The open photo is kept in the browser history
// (as state, so the address stays the same): the back button closes the viewer, not the page.
function PostPhotos({ photos }) {
  const single = photos.length === 1;
  // One photo has its own shape, so nothing moves when it loads; very tall ones are cropped
  const ratio = single ? Math.max(photos[0].width / photos[0].height, 0.8) : 16 / 9;
  const navigate = useNavigate();
  const openPhotoId = useLocation().state?.openPhotoId;
  const openIndex = photos.findIndex((photo) => photo.id === openPhotoId);

  const handleClick = (event, photo) => {
    // Ctrl, Cmd and Shift open the link in a new tab or window, as usual
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate('', { state: { openPhotoId: photo.id } });
  };

  return (
    <>
      <Box
        sx={{
          mt: 1,
          borderRadius: 1,
          overflow: 'hidden',
          display: 'grid',
          gap: '2px',
          aspectRatio: ratio,
          maxWidth: single ? Math.min(photos[0].width, maxWidthFor(ratio)) : maxWidthFor(ratio),
          ...(!single && {
            gridTemplateColumns: '1fr 1fr',
            gridAutoRows: 'minmax(0, 1fr)',
          }),
        }}
      >
        {photos.map((photo, index) => (
          <Box
            key={photo.id}
            component="a"
            href={photo.url}
            aria-haspopup="dialog"
            onClick={(event) => handleClick(event, photo)}
            sx={{
              minWidth: 0,
              minHeight: 0,
              // Of three photos, the first fills the left side
              gridRow: photos.length === 3 && index === 0 ? 'span 2' : undefined,
              '&:focus-visible': { outline: 3, outlineColor: 'primary.main', outlineOffset: -3 },
            }}
          >
            <Box
              component="img"
              src={photo.url}
              alt={photoLabel(index, photos.length)}
              loading="lazy"
              sx={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                display: 'block',
                bgcolor: 'action.hover',
              }}
            />
          </Box>
        ))}
      </Box>
      {openIndex >= 0 && <OpenViewer photos={photos} initialIndex={openIndex} />}
    </>
  );
}

function OpenViewer(props) {
  const navigate = useNavigate();
  const isClosing = useRef(false);

  const close = () => {
    // Going back takes a moment: a double click must not go back twice
    if (isClosing.current) return;
    isClosing.current = true;
    navigate(-1);
  };

  return <PhotoViewer {...props} onClose={close} />;
}
