import Box from '@mui/material/Box';

const photoLabel = (photo, index, count) =>
  photo.alt_text || (count === 1 ? 'Photo' : `Photo ${index + 1} of ${count}`);

// The 1 to 4 photos under a post's text. A click opens the whole photo in a new tab.
export default function PostPhotos({ photos }) {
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
            alt={photoLabel(photo, index, photos.length)}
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
