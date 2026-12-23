import PageHeader from '../components/PageHeader';
import UserListItem from '../components/UserListItem';
import { usePeople } from '../queries/users';

// Everyone else on WeChirp, with follow buttons
export default function People() {
  const { people, followingIds } = usePeople();

  return (
    <>
      <PageHeader title="People" />
      {people.map((user) => (
        <UserListItem
          key={user.id}
          user={user}
          isFollowing={followingIds.includes(user.id)}
          sx={{ px: 2, py: 1.5, borderBottom: 1, borderColor: 'divider' }}
        />
      ))}
    </>
  );
}
