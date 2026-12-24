import Box from '@mui/material/Box';
import Button from '@mui/material/Button';

import { visuallyHidden } from '../utils/visuallyHidden';

// Icon and count in one button, for the action row under a post.
// label and noun are read by screen readers around the visible count, e.g. "Like, 2 likes",
// so the name contains what's on screen (voice control users say what they see).
// Pass the on/off state as aria-pressed or aria-expanded rather than changing the label.
// activeColor: the colour when active (e.g. liked) and on hover.
export default function ActionButton({
  icon,
  count,
  label,
  noun,
  active = false,
  activeColor,
  sx,
  ...props
}) {
  return (
    <Button
      size="small"
      startIcon={icon}
      sx={{
        minWidth: 0,
        px: 1,
        fontWeight: 400,
        color: active ? activeColor : 'text.secondary',
        '&:hover': { color: activeColor, bgcolor: 'action.hover' },
        '& .MuiButton-startIcon': { mr: 0.75 },
        ...sx,
      }}
      {...props}
    >
      <Box component="span" sx={visuallyHidden}>
        {label},{' '}
      </Box>
      {count}
      <Box component="span" sx={visuallyHidden}>
        {' '}
        {noun}
      </Box>
    </Button>
  );
}
