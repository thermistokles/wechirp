import { Link as RouterLink } from 'react-router-dom';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import UserListItem from './UserListItem';
import UserListItemSkeletons from './UserListItemSkeleton';
import { useRecommendedUsers } from '../queries/recommendations';
import { usePeople } from '../queries/users';

const MAX_SUGGESTIONS = 3;

// Right-hand panel: the best recommendations of users to follow, with the reason for each
export default function WhoToFollow() {
  const query = useRecommendedUsers();
  const { followingIds } = usePeople();
  // Someone just followed disappears at once, before the new recommendations arrive
  const suggestions = (query.data ?? []).filter((user) => !followingIds.includes(user.id));

  return (
    <Card component="section" aria-labelledby="who-to-follow-title" sx={{ p: 2 }}>
      <Typography id="who-to-follow-title" variant="h6" component="h2" sx={{ fontWeight: 700 }}>
        Who to follow
      </Typography>

      {query.isPending ? (
        <Box sx={{ mt: 2 }}>
          <UserListItemSkeletons count={MAX_SUGGESTIONS} spacing={2} />
        </Box>
      ) : query.isError ? (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          Couldn&apos;t load suggestions.{' '}
          <Link
            component="button"
            onClick={() => query.refetch()}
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
            <UserListItem key={user.id} user={user} isFollowing={false} detail={user.reason} />
          ))}
        </Stack>
      )}

      <Link component={RouterLink} to="/people" variant="body2" sx={{ display: 'block', mt: 2 }}>
        Show all people
      </Link>
    </Card>
  );
}
