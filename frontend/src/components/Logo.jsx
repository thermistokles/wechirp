import { Link as RouterLink } from 'react-router-dom';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import FlutterDashIcon from '@mui/icons-material/FlutterDash';

// App icon and name, linking to `to`. `compact` shows only the icon.
export default function Logo({ to = '/', compact = false, sx }) {
  return (
    <Box
      component={RouterLink}
      to={to}
      aria-label="WeChirp home"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 1,
        color: 'inherit',
        textDecoration: 'none',
        ...sx,
      }}
    >
      <FlutterDashIcon />
      {!compact && (
        <Typography variant="h6" component="span" sx={{ fontWeight: 700 }}>
          WeChirp
        </Typography>
      )}
    </Box>
  );
}
