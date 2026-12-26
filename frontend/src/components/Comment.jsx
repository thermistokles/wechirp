import Box from '@mui/material/Box';

import AuthorLine from './AuthorLine';
import RichText from './RichText';
import UserAvatar from './UserAvatar';
import { AvatarLink } from './UserLink';

export default function Comment({ comment }) {
  return (
    <Box sx={{ display: 'flex', gap: 1.5 }}>
      <AvatarLink userId={comment.user.id}>
        <UserAvatar username={comment.user.username} src={comment.user.avatar} size={32} />
      </AvatarLink>
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <AuthorLine user={comment.user} date={comment.created_at} />
        <RichText html={comment.content} sx={{ mt: 0.25 }} />
      </Box>
    </Box>
  );
}
