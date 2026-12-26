import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import LinearProgress from '@mui/material/LinearProgress';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import CloseIcon from '@mui/icons-material/Close';

import { MAX_ALT_TEXT_LENGTH } from '../utils/photos';

// The photos added to a new post (see usePhotoUploads): their upload progress, a
// description for people who can't see them, and buttons to remove or retry
export default function PhotoPreviews({ photos, onRemove, onRetry, onAltTextChange, disabled }) {
  return (
    <Box
      component="ul"
      aria-label="Photos to post"
      sx={{
        listStyle: 'none',
        m: 0,
        mt: 1,
        p: 0,
        display: 'grid',
        gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
        gap: 1,
      }}
    >
      {photos.map((photo, index) => {
        const name = `photo ${index + 1}`;
        return (
          <li key={photo.key}>
            <Box
              sx={{
                position: 'relative',
                height: 140,
                borderRadius: 1,
                overflow: 'hidden',
                bgcolor: 'action.hover',
              }}
            >
              <Box
                component="img"
                src={photo.previewUrl}
                alt={photo.altText || `Preview of ${name}`}
                sx={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  display: 'block',
                  opacity: photo.status === 'done' ? 1 : 0.5,
                }}
              />
              <IconButton
                size="small"
                aria-label={`Remove ${name}`}
                disabled={disabled}
                onClick={() => onRemove(photo)}
                sx={{
                  position: 'absolute',
                  top: 6,
                  right: 6,
                  // The same in both themes, as it lies on the photo
                  color: '#fff',
                  bgcolor: 'rgba(0, 0, 0, 0.65)',
                  '&:hover': { bgcolor: 'rgba(0, 0, 0, 0.8)' },
                }}
              >
                <CloseIcon fontSize="small" />
              </IconButton>
              {photo.status === 'uploading' && (
                <LinearProgress
                  variant={photo.progress < 100 ? 'determinate' : 'indeterminate'}
                  value={photo.progress}
                  aria-label={`Uploading ${name}`}
                  sx={{ position: 'absolute', bottom: 0, left: 0, right: 0 }}
                />
              )}
            </Box>
            {photo.status === 'error' ? (
              <Typography variant="body2" color="error" role="alert" sx={{ mt: 0.5 }}>
                {photo.error}{' '}
                <Button size="small" disabled={disabled} onClick={() => onRetry(photo)}>
                  Try again
                </Button>
              </Typography>
            ) : (
              <TextField
                size="small"
                variant="standard"
                fullWidth
                placeholder="Describe this photo"
                value={photo.altText}
                disabled={disabled}
                onChange={(event) => onAltTextChange(photo.key, event.target.value)}
                // Enter would send the post
                onKeyDown={(event) => event.key === 'Enter' && event.preventDefault()}
                slotProps={{
                  htmlInput: {
                    'aria-label': `Description of ${name}`,
                    maxLength: MAX_ALT_TEXT_LENGTH,
                  },
                }}
                sx={{ mt: 0.5 }}
              />
            )}
          </li>
        );
      })}
    </Box>
  );
}
