import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import UserAvatar from './UserAvatar';
import { formatRelativeTime } from '../utils/formatDate';

// Avatar, username and time, at the top of a post or comment
export default function AuthorHeader({ username, date, small = false }) {
  return (
    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
      <UserAvatar username={username} size={small ? 28 : 40} />
      <Box>
        <Typography variant="subtitle2" component="span" sx={{ fontWeight: 600 }}>
          {username}
        </Typography>
        <Typography
          variant="caption"
          color="text.secondary"
          component="time"
          dateTime={date}
          title={new Date(date).toLocaleString()}
          sx={{ display: 'block' }}
        >
          {formatRelativeTime(date)}
        </Typography>
      </Box>
    </Stack>
  );
}
