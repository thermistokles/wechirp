import { Link as RouterLink } from 'react-router-dom';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import FlutterDashIcon from '@mui/icons-material/FlutterDash';

// App name and icon, linking to `to`
export default function Logo({ to = '/' }) {
  return (
    <Box
      component={RouterLink}
      to={to}
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        color: 'inherit',
        textDecoration: 'none',
      }}
    >
      <FlutterDashIcon />
      <Typography variant="h6" component="span" fontWeight={700}>
        WeChirp
      </Typography>
    </Box>
  );
}
