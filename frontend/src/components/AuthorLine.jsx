import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

import UserLink from './UserLink';
import { formatDateTime, formatTimeAgo } from '../utils/formatDate';

// "username · 5h", with the name linking to the profile, at the top of a post or comment; the full date shows on hover
export default function AuthorLine({ user, date }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.5, minWidth: 0 }}>
      <Typography variant="subtitle2" component="span" noWrap sx={{ fontWeight: 700 }}>
        <UserLink userId={user.id}>{user.username}</UserLink>
      </Typography>
      <Typography variant="body2" component="span" color="text.secondary" aria-hidden="true">
        ·
      </Typography>
      <Typography
        variant="body2"
        component="time"
        color="text.secondary"
        dateTime={date}
        title={formatDateTime(date)}
        sx={{ flexShrink: 0 }}
      >
        {formatTimeAgo(date)}
      </Typography>
    </Box>
  );
}
