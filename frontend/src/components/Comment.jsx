import Box from '@mui/material/Box';

import AuthorLine from './AuthorLine';
import RichText from './RichText';
import UserAvatar from './UserAvatar';

export default function Comment({ comment }) {
  return (
    <Box sx={{ display: 'flex', gap: 1.5 }}>
      <UserAvatar username={comment.user.username} size={32} />
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <AuthorLine username={comment.user.username} date={comment.created_at} />
        <RichText html={comment.content} sx={{ mt: 0.25 }} />
      </Box>
    </Box>
  );
}
