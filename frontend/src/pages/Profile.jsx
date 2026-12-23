import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import UserCard from '../components/UserCard';
import { useAuth } from '../auth/useAuth';
import { useUsers } from '../queries/users';

// For now this lists the other users so they can be followed (see checklist part 3)
export default function Profile() {
  const { user: currentUser } = useAuth();
  const { data: users = [] } = useUsers();

  // The login response has no follow list, so read it from the current user's entry
  const following = users.find((user) => user.id === currentUser.id)?.following ?? [];
  const otherUsers = users.filter((user) => user.id !== currentUser.id);

  return (
    <Box sx={{ maxWidth: 600, mx: 'auto' }}>
      <Typography variant="h5" component="h1" gutterBottom>
        People
      </Typography>
      <Stack spacing={2}>
        {otherUsers.map((user) => (
          <UserCard key={user.id} user={user} isFollowing={following.includes(user.id)} />
        ))}
      </Stack>
    </Box>
  );
}
