import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import Typography from '@mui/material/Typography';

const WARN_AT = 20; // remaining characters

// Hidden on screen but read by screen readers
const visuallyHidden = {
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
};

// Ring that fills up as the text gets longer; shows the remaining count near the limit
export default function CharacterCounter({ length, maxLength }) {
  const remaining = maxLength - length;
  const color = remaining < 0 ? 'error' : remaining <= WARN_AT ? 'warning' : 'primary';
  const size = remaining <= WARN_AT ? 28 : 22;

  return (
    <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1 }}>
      <Box sx={{ position: 'relative', display: 'inline-flex' }} aria-hidden="true">
        {/* Grey track behind the coloured progress */}
        <CircularProgress
          variant="determinate"
          value={100}
          size={size}
          thickness={4}
          sx={{ color: 'divider' }}
        />
        <CircularProgress
          variant="determinate"
          value={Math.min(100, (length / maxLength) * 100)}
          size={size}
          thickness={4}
          color={color}
          sx={{ position: 'absolute', left: 0 }}
        />
      </Box>
      {/* Announced to screen readers only near the limit */}
      <Box role="status" aria-live="polite">
        {remaining <= WARN_AT && (
          <Typography variant="caption" color={remaining < 0 ? 'error' : 'text.secondary'}>
            {remaining}
            <Box component="span" sx={visuallyHidden}>
              {remaining < 0 ? ' characters over the limit' : ' characters left'}
            </Box>
          </Typography>
        )}
      </Box>
    </Box>
  );
}
