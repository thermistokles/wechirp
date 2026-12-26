import Box from '@mui/material/Box';

const photoLabel = (index, count) => (count === 1 ? 'Photo' : `Photo ${index + 1} of ${count}`);

// The photos (1 to 4) or video under a post's text
export default function PostMedia({ media }) {
  if (media[0].kind === 'video') return <PostVideo video={media[0]} />;
  return <PostPhotos photos={media} />;
}

function PostVideo({ video }) {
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
        // The video's own shape, so nothing moves when it loads; very tall ones get bars
        aspectRatio: Math.max(video.width / video.height, 0.8),
      }}
    />
  );
}

// A click opens the whole photo in a new tab
function PostPhotos({ photos }) {
  const single = photos.length === 1;

  return (
    <Box
      sx={{
        mt: 1,
        borderRadius: 1,
        overflow: 'hidden',
        display: 'grid',
        gap: '2px',
        ...(single
          ? {
              // The photo's own shape, so nothing moves when it loads; very tall ones are cropped
              aspectRatio: Math.max(photos[0].width / photos[0].height, 0.8),
              maxWidth: photos[0].width,
            }
          : {
              aspectRatio: '16 / 9',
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
          target="_blank"
          rel="noopener noreferrer"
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
  );
}
