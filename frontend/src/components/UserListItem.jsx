import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

import FollowButton from './FollowButton';
import UserAvatar from './UserAvatar';
import UserLink, { AvatarLink } from './UserLink';
import { useAuth } from '../auth/useAuth';
import { formatDate } from '../utils/formatDate';

// One user in a list: avatar and name (both link to the profile), join date and a follow button
export default function UserListItem({ user, isFollowing, sx }) {
  const { user: currentUser } = useAuth();

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, ...sx }}>
      <AvatarLink userId={user.id}>
        <UserAvatar username={user.username} src={user.avatar} />
      </AvatarLink>
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <Typography variant="subtitle2" component="p" noWrap sx={{ fontWeight: 700 }}>
          <UserLink userId={user.id}>{user.username}</UserLink>
        </Typography>
        <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
          Joined {formatDate(user.created_at)}
        </Typography>
      </Box>
      {/* You can't follow yourself */}
      {user.id !== currentUser.id && <FollowButton userId={user.id} isFollowing={isFollowing} />}
    </Box>
  );
}
