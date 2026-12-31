import { Link as RouterLink } from 'react-router-dom';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import FlutterDashIcon from '@mui/icons-material/FlutterDash';

// App icon and name, linking to `to`. `compact` shows only the icon.
// label: a word after the name, for a part of the app such as the advertiser portal.
export default function Logo({ to = '/', label, compact = false, sx }) {
  return (
    <Box
      component={RouterLink}
      to={to}
      aria-label={label ? `WeChirp ${label} home` : 'WeChirp home'}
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
          {label && (
            <Typography
              variant="body2"
              component="span"
              sx={{ ml: 0.75, fontWeight: 600, opacity: 0.8 }}
            >
              {label}
            </Typography>
          )}
        </Typography>
      )}
    </Box>
  );
}
