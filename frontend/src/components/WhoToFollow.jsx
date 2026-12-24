import { Link as RouterLink } from 'react-router-dom';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import UserListItem from './UserListItem';
import UserListItemSkeletons from './UserListItemSkeleton';
import { usePeople } from '../queries/users';

const MAX_SUGGESTIONS = 3;

// Right-hand panel: a few users the current user doesn't follow yet
export default function WhoToFollow() {
  const peopleQuery = usePeople();
  const { people, followingIds } = peopleQuery;
  const suggestions = people.filter((user) => !followingIds.includes(user.id));

  return (
    <Card component="section" aria-labelledby="who-to-follow-title" sx={{ p: 2 }}>
      <Typography id="who-to-follow-title" variant="h6" component="h2" sx={{ fontWeight: 700 }}>
        Who to follow
      </Typography>

      {peopleQuery.isPending ? (
        <Box sx={{ mt: 2 }}>
          <UserListItemSkeletons count={MAX_SUGGESTIONS} spacing={2} />
        </Box>
      ) : peopleQuery.isError ? (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          Couldn&apos;t load suggestions.{' '}
          <Link
            component="button"
            onClick={() => peopleQuery.refetch()}
            sx={{ verticalAlign: 'baseline' }}
          >
            Try again
          </Link>
        </Typography>
      ) : suggestions.length === 0 ? (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          You&apos;re following everyone. Nice!
        </Typography>
      ) : (
        <Stack spacing={2} sx={{ mt: 2 }}>
          {suggestions.slice(0, MAX_SUGGESTIONS).map((user) => (
            <UserListItem key={user.id} user={user} isFollowing={false} />
          ))}
        </Stack>
      )}

      <Link component={RouterLink} to="/people" variant="body2" sx={{ display: 'block', mt: 2 }}>
        Show all people
      </Link>
    </Card>
  );
}
