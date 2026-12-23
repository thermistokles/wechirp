import { Link as RouterLink } from 'react-router-dom';
import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Toolbar from '@mui/material/Toolbar';

import Logo from './Logo';

// Top bar on the public pages
export default function TopNavbar() {
  return (
    <AppBar
      position="sticky"
      color="inherit"
      elevation={0}
      sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: 'background.paper' }}
    >
      <Container maxWidth="lg">
        <Toolbar disableGutters sx={{ gap: 1 }}>
          <Logo sx={{ color: 'primary.main' }} />
          <Box sx={{ flexGrow: 1 }} />
          <Button component={RouterLink} to="/login" color="inherit">
            Log in
          </Button>
          <Button component={RouterLink} to="/register" variant="contained">
            Sign up
          </Button>
        </Toolbar>
      </Container>
    </AppBar>
  );
}
