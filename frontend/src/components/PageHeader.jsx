import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

// Title bar at the top of the feed column; stays visible while scrolling (tablet and up)
export default function PageHeader({ title }) {
  return (
    <Box
      sx={{
        position: { xs: 'static', sm: 'sticky' },
        top: 0,
        zIndex: 1,
        px: 2,
        py: 1.5,
        bgcolor: 'background.paper',
        borderBottom: 1,
        borderColor: 'divider',
      }}
    >
      <Typography variant="h6" component="h1" sx={{ fontWeight: 700 }}>
        {title}
      </Typography>
    </Box>
  );
}
