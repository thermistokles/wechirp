import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import Toolbar from '@mui/material/Toolbar';
import useMediaQuery from '@mui/material/useMediaQuery';
import MenuIcon from '@mui/icons-material/Menu';

import Logo from '../components/Logo';
import SideNav from '../components/SideNav';
import WhoToFollow from '../components/WhoToFollow';

const FEED_WIDTH = 600;
const ASIDE_WIDTH = 350;
const NAV_WIDTH = { sm: 88, md: 260 };

// Frame for logged-in pages, in three columns:
//   phone:        top bar with a slide-in menu, then the content
//   tablet:       menu (icons only below md) | content
//   desktop (lg): menu | content (600px) | "Who to follow"
export default function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const compactNav = useMediaQuery((theme) => theme.breakpoints.only('sm'));

  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', minHeight: '100vh' }}>
      {/* Phone: top bar and slide-in menu */}
      <AppBar position="fixed" sx={{ display: { sm: 'none' } }}>
        <Toolbar>
          <IconButton
            color="inherit"
            edge="start"
            aria-label="Open menu"
            onClick={() => setMobileOpen(true)}
            sx={{ mr: 1 }}
          >
            <MenuIcon />
          </IconButton>
          <Logo to="/dashboard" />
        </Toolbar>
      </AppBar>
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        ModalProps={{ keepMounted: true }}
        sx={{ display: { sm: 'none' }, '& .MuiDrawer-paper': { width: 280 } }}
      >
        <SideNav onNavigate={() => setMobileOpen(false)} />
      </Drawer>

      {/* Tablet and up: menu column that stays in place while the content scrolls */}
      <Box
        component="header"
        sx={{ display: { xs: 'none', sm: 'block' }, width: NAV_WIDTH, flexShrink: 0 }}
      >
        <Box sx={{ position: 'sticky', top: 0, height: '100vh' }}>
          <SideNav compact={compactNav} />
        </Box>
      </Box>

      <Box
        component="main"
        sx={{
          width: '100%',
          maxWidth: FEED_WIDTH,
          minWidth: 0,
          minHeight: '100vh',
          bgcolor: 'background.paper',
          // Side borders from tablet up (set by width so the divider colour is kept)
          borderStyle: 'solid',
          borderColor: 'divider',
          borderWidth: { xs: 0, sm: '0 1px' },
        }}
      >
        {/* Spacer for the phone top bar */}
        <Toolbar sx={{ display: { sm: 'none' } }} />
        <Outlet />
      </Box>

      {/* Desktop: suggestions column */}
      <Box
        component="aside"
        aria-label="Suggestions"
        sx={{ display: { xs: 'none', lg: 'block' }, width: ASIDE_WIDTH, flexShrink: 0, px: 3 }}
      >
        <Box sx={{ position: 'sticky', top: 0, pt: 2 }}>
          <WhoToFollow />
        </Box>
      </Box>
    </Box>
  );
}
