import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import LinearProgress from '@mui/material/LinearProgress';
import Typography from '@mui/material/Typography';
import CloseIcon from '@mui/icons-material/Close';

// The photos or video added to a new post or ad (see useMediaUploads): their upload progress,
// and buttons to remove or retry
export default function MediaPreviews({
  items,
  label = 'Photos and videos to post',
  onRemove,
  onRetry,
  disabled,
}) {
  return (
    <Box
      component="ul"
      aria-label={label}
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
      {items.map((item, index) => {
        const isVideo = item.kind === 'video';
        const name = isVideo ? 'video' : `photo ${index + 1}`;
        return (
          <li key={item.key}>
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
                // The browser may not be able to show the original of a video, but it can
                // show the picture that the server makes
                {...(isVideo && !item.poster
                  ? { component: 'video', muted: true, 'aria-label': `Preview of ${name}` }
                  : { component: 'img', alt: `Preview of ${name}` })}
                src={item.poster ?? item.previewUrl}
                sx={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  display: 'block',
                  opacity: item.status === 'done' ? 1 : 0.5,
                }}
              />
              <IconButton
                size="small"
                aria-label={`Remove ${name}`}
                disabled={disabled}
                onClick={() => onRemove(item)}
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
              {item.status === 'processing' && (
                <Typography
                  variant="body2"
                  role="status"
                  sx={{
                    position: 'absolute',
                    bottom: 10,
                    left: 8,
                    px: 1,
                    borderRadius: 1,
                    color: '#fff',
                    bgcolor: 'rgba(0, 0, 0, 0.65)',
                  }}
                >
                  Processing video...
                </Typography>
              )}
              {['uploading', 'processing'].includes(item.status) && (
                <LinearProgress
                  variant={item.progress < 100 ? 'determinate' : 'indeterminate'}
                  value={item.progress}
                  aria-label={`${item.status === 'uploading' ? 'Uploading' : 'Processing'} ${name}`}
                  sx={{ position: 'absolute', bottom: 0, left: 0, right: 0 }}
                />
              )}
            </Box>
            {item.status === 'error' && (
              <Typography variant="body2" color="error" role="alert" sx={{ mt: 0.5 }}>
                {item.error}{' '}
                <Button size="small" disabled={disabled} onClick={() => onRetry(item)}>
                  Try again
                </Button>
              </Typography>
            )}
          </li>
        );
      })}
    </Box>
  );
}
