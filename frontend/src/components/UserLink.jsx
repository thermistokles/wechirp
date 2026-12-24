import { Link as RouterLink } from 'react-router-dom';
import Link from '@mui/material/Link';

import { profilePath } from '../utils/paths';

// A link to a user's profile that looks like the surrounding text until hovered
export default function UserLink({ userId, children, sx, ...props }) {
  return (
    <Link
      component={RouterLink}
      to={profilePath(userId)}
      color="inherit"
      underline="hover"
      sx={sx}
      {...props}
    >
      {children}
    </Link>
  );
}

// The user's avatar as a link to their profile. Hidden from keyboard and screen
// readers, since the username next to it is the same link.
export function AvatarLink({ userId, children }) {
  return (
    <RouterLink
      to={profilePath(userId)}
      tabIndex={-1}
      aria-hidden
      style={{ flexShrink: 0, textDecoration: 'none', alignSelf: 'flex-start' }}
    >
      {children}
    </RouterLink>
  );
}
