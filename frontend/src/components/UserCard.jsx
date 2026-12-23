import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';

import UserAvatar from './UserAvatar';
import { useToggleFollow } from '../queries/users';
import { formatDate } from '../utils/formatDate';

export default function UserCard({ user, isFollowing }) {
  const toggleFollow = useToggleFollow();

  const handleClick = () => {
    toggleFollow.mutate({ userId: user.id, follow: !isFollowing });
  };

  return (
    <Card>
      <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        <UserAvatar username={user.username} />
        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
          <Typography fontWeight={600} noWrap>
            {user.username}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Joined {formatDate(user.created_at)}
          </Typography>
        </Box>
        <Button
          size="small"
          variant={isFollowing ? 'outlined' : 'contained'}
          onClick={handleClick}
          disabled={toggleFollow.isPending}
        >
          {isFollowing ? 'Unfollow' : 'Follow'}
        </Button>
      </CardContent>
    </Card>
  );
}
