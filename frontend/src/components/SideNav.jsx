import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import HomeIcon from '@mui/icons-material/Home';
import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import LogoutIcon from '@mui/icons-material/Logout';
import PeopleIcon from '@mui/icons-material/People';
import PeopleOutlinedIcon from '@mui/icons-material/PeopleOutlined';
import PersonIcon from '@mui/icons-material/Person';
import PersonOutlineIcon from '@mui/icons-material/PersonOutlined';
import SettingsIcon from '@mui/icons-material/Settings';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';

import Logo from './Logo';
import UserAvatar from './UserAvatar';
import { useAuth } from '../auth/useAuth';
import { profilePath } from '../utils/paths';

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

// Main menu: logo, page links, and the current user with theme and logout buttons.
// compact: icons only (small tablets). onNavigate: called after a link is clicked.
export default function SideNav({ compact = false, onNavigate }) {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  // Leave the protected pages first: logging out while still on one would make
  // ProtectedRoute redirect to /login instead. flushSync commits the new location
  // right away rather than as a transition that the logout update would overtake.
  const handleLogout = async () => {
    await navigate('/', { flushSync: true });
    logout();
  };

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: compact ? 'center' : 'stretch',
        height: '100%',
        px: compact ? 1 : 2,
        py: 2,
      }}
    >
      <Logo
        to="/dashboard"
        compact={compact}
        sx={{ color: 'primary.main', px: compact ? 0 : 1.5, mb: 2, minHeight: 40 }}
      />

      <Box component="nav" aria-label="Main">
        <List>
          {navItems(user.id).map(({ label, path, icon, activeIcon }) => {
            const active = pathname === path;
            return (
              <ListItem key={path} disablePadding sx={{ mb: 0.5 }}>
                <Tooltip title={compact ? label : ''} placement="right">
                  <ListItemButton
                    component={RouterLink}
                    to={path}
                    onClick={onNavigate}
                    aria-current={active ? 'page' : undefined}
                    aria-label={compact ? label : undefined}
                    sx={{ borderRadius: 9999, justifyContent: compact ? 'center' : 'flex-start' }}
                  >
                    <ListItemIcon sx={{ minWidth: compact ? 0 : 44, color: 'text.primary' }}>
                      {active ? activeIcon : icon}
                    </ListItemIcon>
                    {!compact && (
                      <ListItemText
                        primary={label}
                        slotProps={{
                          primary: { sx: { fontWeight: active ? 700 : 400, fontSize: 18 } },
                        }}
                      />
                    )}
                  </ListItemButton>
                </Tooltip>
              </ListItem>
            );
          })}
        </List>
      </Box>

      <Box sx={{ flexGrow: 1 }} />

      <Box
        sx={{
          display: 'flex',
          flexDirection: compact ? 'column' : 'row',
          alignItems: 'center',
          gap: compact ? 0.5 : 1,
          px: compact ? 0 : 1,
        }}
      >
        {!compact && (
          <>
            <UserAvatar username={user.username} />
            <Typography noWrap sx={{ fontWeight: 700, flexGrow: 1, minWidth: 0 }}>
              {user.username}
            </Typography>
          </>
        )}
        <Tooltip title="Log out" placement={compact ? 'right' : 'top'}>
          <IconButton aria-label="Log out" onClick={handleLogout}>
            <LogoutIcon />
          </IconButton>
        </Tooltip>
      </Box>
    </Box>
  );
}
