import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

import { formatDateTime, formatTimeAgo } from '../utils/formatDate';

// "username · 5h" at the top of a post or comment; the full date shows on hover
export default function AuthorLine({ username, date }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 0.5, minWidth: 0 }}>
      <Typography variant="subtitle2" component="span" noWrap sx={{ fontWeight: 700 }}>
        {username}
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
