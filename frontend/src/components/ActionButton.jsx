import Button from '@mui/material/Button';

// Icon and count in one button, for the action row under a post.
// activeColor: the colour when active (e.g. liked) and on hover.
export default function ActionButton({ icon, count, active = false, activeColor, sx, ...props }) {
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
      {count}
    </Button>
  );
}
