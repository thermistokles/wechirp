import { useState } from 'react';
import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import Toolbar from '@mui/material/Toolbar';
import useMediaQuery from '@mui/material/useMediaQuery';
import MenuIcon from '@mui/icons-material/Menu';

import SkipLink from '../components/SkipLink';
import { useRouteFocus } from '../hooks/useRouteFocus';

const NAV_WIDTH = { sm: 88, md: 260 };

// The menu around logged-in pages, for members (AppLayout) and advertisers (BusinessLayout):
//   phone:          top bar with a slide-in menu, then the content
//   tablet and up:  menu (icons only below md) | content
// renderNav: gets the props compact and onNavigate for the menu. children: the columns next to
// it, starting with the <main> element, which should grow to fill the width.
export default function AppFrame({ logo, renderNav, children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const compactNav = useMediaQuery((theme) => theme.breakpoints.only('sm'));
  useRouteFocus();

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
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
          {logo}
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
        {renderNav({ onNavigate: () => setMobileOpen(false) })}
      </Drawer>

      {/* Tablet and up: menu column that stays in place while the content scrolls */}
      <Box
        component="header"
        sx={{ display: { xs: 'none', sm: 'block' }, width: NAV_WIDTH, flexShrink: 0 }}
      >
        <Box sx={{ position: 'sticky', top: 0, height: '100vh' }}>
          {renderNav({ compact: compactNav })}
        </Box>
      </Box>

      {children}
    </Box>
  );
}
