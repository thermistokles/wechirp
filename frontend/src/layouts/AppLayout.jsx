import { Outlet } from 'react-router-dom';
import Box from '@mui/material/Box';
import Toolbar from '@mui/material/Toolbar';
import HomeIcon from '@mui/icons-material/Home';
import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import PeopleIcon from '@mui/icons-material/People';
import PeopleOutlinedIcon from '@mui/icons-material/PeopleOutlined';
import PersonIcon from '@mui/icons-material/Person';
import PersonOutlineIcon from '@mui/icons-material/PersonOutlined';
import SettingsIcon from '@mui/icons-material/Settings';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';

import AppFrame from './AppFrame';
import { useAuth } from '../auth/useAuth';
import Logo from '../components/Logo';
import SideNav from '../components/SideNav';
import { MAIN_CONTENT_ID } from '../components/SkipLink';
import WhoToFollow from '../components/WhoToFollow';
import { profilePath } from '../utils/paths';

const FEED_WIDTH = 600;
const ASIDE_WIDTH = 350;

// Filled icon for the current page, outlined for the others
const navItems = (userId) => [
  { label: 'Home', path: '/dashboard', icon: <HomeOutlinedIcon />, activeIcon: <HomeIcon /> },
  { label: 'People', path: '/people', icon: <PeopleOutlinedIcon />, activeIcon: <PeopleIcon /> },
  {
    label: 'Profile',
    path: profilePath(userId),
    icon: <PersonOutlineIcon />,
    activeIcon: <PersonIcon />,
  },
  {
    label: 'Settings',
    path: '/settings',
    icon: <SettingsOutlinedIcon />,
    activeIcon: <SettingsIcon />,
  },
];

// Frame for members' pages: the menu (see AppFrame), the content (600px), and on desktop (lg)
// "Who to follow"
export default function AppLayout() {
  const { user } = useAuth();

  return (
    <AppFrame
      logo={<Logo to="/dashboard" />}
      renderNav={(props) => (
        <SideNav
          logo={<Logo to="/dashboard" compact={props.compact} />}
          items={navItems(user.id)}
          name={user.username}
          avatar={user.avatar}
          {...props}
        />
      )}
    >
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
    </AppFrame>
  );
}
