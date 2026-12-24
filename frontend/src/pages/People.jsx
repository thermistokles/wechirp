import PeopleOutlinedIcon from '@mui/icons-material/PeopleOutlined';

import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import PageHeader from '../components/PageHeader';
import UserListItem from '../components/UserListItem';
import UserListItemSkeletons from '../components/UserListItemSkeleton';
import { usePeople } from '../queries/users';

const itemSx = { px: 2, py: 1.5, borderBottom: 1, borderColor: 'divider' };

// Everyone else on WeChirp, with follow buttons
export default function People() {
  const peopleQuery = usePeople();

  return (
    <>
      <PageHeader title="People" />
      <PeopleList query={peopleQuery} />
    </>
  );
}

function PeopleList({ query }) {
  const { people, followingIds } = query;

  if (query.isPending) return <UserListItemSkeletons count={6} itemSx={itemSx} />;
  if (query.isError) return <ErrorState title="Couldn't load people" query={query} />;
  if (people.length === 0) {
    return (
      <EmptyState
        icon={<PeopleOutlinedIcon />}
        title="No one else is here yet"
        description="When other people join WeChirp, you'll find them here."
      />
    );
  }

  return people.map((user) => (
    <UserListItem
      key={user.id}
      user={user}
      isFollowing={followingIds.includes(user.id)}
      sx={itemSx}
    />
  ));
}
