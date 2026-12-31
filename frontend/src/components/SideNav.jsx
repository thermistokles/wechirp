import { Link as RouterLink, useLocation } from 'react-router-dom';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import LogoutIcon from '@mui/icons-material/Logout';

import UserAvatar from './UserAvatar';
import { useAuth } from '../auth/useAuth';

// Main menu: logo, page links, and the current user or company with a logout button.
// items: [{ label, path, icon, activeIcon }].
// compact: icons only (small tablets). onNavigate: called after a link is clicked.
export default function SideNav({ logo, items, name, avatar, compact = false, onNavigate }) {
  const { logout } = useAuth();
  const { pathname } = useLocation();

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
      <Box
        sx={{
          display: 'flex',
          color: 'primary.main',
          px: compact ? 0 : 1.5,
          mb: 2,
          minHeight: 40,
        }}
      >
        {logo}
      </Box>

      <Box component="nav" aria-label="Main">
        <List>
          {items.map(({ label, path, icon, activeIcon }) => {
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
            <UserAvatar username={name} src={avatar} />
            <Typography noWrap sx={{ fontWeight: 700, flexGrow: 1, minWidth: 0 }}>
              {name}
            </Typography>
          </>
        )}
        <Tooltip title="Log out" placement={compact ? 'right' : 'top'}>
          <IconButton aria-label="Log out" onClick={logout}>
            <LogoutIcon />
          </IconButton>
        </Tooltip>
      </Box>
    </Box>
  );
}
