import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

import FollowButton from './FollowButton';
import UserAvatar from './UserAvatar';
import { formatDate } from '../utils/formatDate';

// One user in a list: avatar, name, join date and a follow button
export default function UserListItem({ user, isFollowing, sx }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, ...sx }}>
      <UserAvatar username={user.username} />
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <Typography variant="subtitle2" noWrap sx={{ fontWeight: 700 }}>
          {user.username}
        </Typography>
        <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
          Joined {formatDate(user.created_at)}
        </Typography>
      </Box>
      <FollowButton userId={user.id} isFollowing={isFollowing} />
    </Box>
  );
}
