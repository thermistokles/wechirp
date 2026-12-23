import Button from '@mui/material/Button';

import { useToggleFollow } from '../queries/users';

export default function FollowButton({ userId, isFollowing }) {
  const toggleFollow = useToggleFollow();

  return (
    <Button
      size="small"
      variant={isFollowing ? 'outlined' : 'contained'}
      onClick={() => toggleFollow.mutate({ userId, follow: !isFollowing })}
      disabled={toggleFollow.isPending}
      sx={{ flexShrink: 0 }}
    >
      {isFollowing ? 'Unfollow' : 'Follow'}
    </Button>
  );
}
