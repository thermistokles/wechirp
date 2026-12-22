import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

import AuthorHeader from './AuthorHeader';

export default function Comment({ comment }) {
  return (
    <Box sx={{ pl: 1.5, borderLeft: 2, borderColor: 'divider' }}>
      <AuthorHeader username={comment.user.username} date={comment.created_at} small />
      <Typography variant="body2" sx={{ mt: 1 }}>
        {comment.content}
      </Typography>
    </Box>
  );
}
