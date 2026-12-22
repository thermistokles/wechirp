import { Link as RouterLink } from 'react-router-dom';
import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Toolbar from '@mui/material/Toolbar';

import Logo from './Logo';

export default function TopNavbar() {
  return (
    <AppBar position="static">
      <Toolbar>
        <Logo />
        <Box sx={{ flexGrow: 1 }} />
        <Button component={RouterLink} to="/login" color="inherit">
          Log in
        </Button>
        <Button component={RouterLink} to="/register" color="inherit">
          Sign up
        </Button>
      </Toolbar>
    </AppBar>
  );
}
