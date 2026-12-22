import Box from '@mui/material/Box';

import AuthorHeader from './AuthorHeader';
import RichText from './RichText';

export default function Comment({ comment }) {
  return (
    <Box sx={{ pl: 1.5, borderLeft: 2, borderColor: 'divider' }}>
      <AuthorHeader username={comment.user.username} date={comment.created_at} small />
      <RichText html={comment.content} sx={{ mt: 1 }} />
    </Box>
  );
}
