import { Suspense, useState } from 'react';
import { Outlet } from 'react-router-dom';
import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import Toolbar from '@mui/material/Toolbar';
import useMediaQuery from '@mui/material/useMediaQuery';
import MenuIcon from '@mui/icons-material/Menu';

import Logo from '../components/Logo';
import PageFallback from '../components/PageFallback';
import SideNav from '../components/SideNav';
import SkipLink, { MAIN_CONTENT_ID } from '../components/SkipLink';
import WhoToFollow from '../components/WhoToFollow';
import { useRouteFocus } from '../hooks/useRouteFocus';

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
  useRouteFocus();

  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', minHeight: '100vh' }}>
      <SkipLink />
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
        // Closing gives focus back to the menu button; after choosing a link,
        // useRouteFocus then moves it on to the new page's heading
        ModalProps={{ keepMounted: true }}
        slotProps={{ paper: { 'aria-label': 'Menu' } }}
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
        id={MAIN_CONTENT_ID}
        tabIndex={-1}
        sx={{
          outline: 'none',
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
        <Suspense fallback={<PageFallback />}>
          <Outlet />
        </Suspense>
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
