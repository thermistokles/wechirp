import Button from '@mui/material/Button';

import { useToggleFollow } from '../queries/users';

// The label changes as soon as it's clicked (see useToggleFollow), so it stays enabled
export default function FollowButton({ userId, isFollowing }) {
  const toggleFollow = useToggleFollow(userId);

  return (
    <Button
      size="small"
      variant={isFollowing ? 'outlined' : 'contained'}
      onClick={() => toggleFollow.mutate(!isFollowing)}
      sx={{ flexShrink: 0 }}
    >
      {isFollowing ? 'Unfollow' : 'Follow'}
    </Button>
  );
}
