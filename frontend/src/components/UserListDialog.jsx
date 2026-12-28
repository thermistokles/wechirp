import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import CloseIcon from '@mui/icons-material/Close';
import PeopleOutlinedIcon from '@mui/icons-material/PeopleOutlined';

import EmptyState from './EmptyState';
import ErrorState from './ErrorState';
import UserListItem from './UserListItem';
import UserListItemSkeletons from './UserListItemSkeleton';
import { usePeople } from '../queries/users';

const itemSx = { px: 2, py: 1.5 };

// A list of users with follow buttons, over the page.
// query: a query result with the `users` to show (useFollowList, useUsersByIds)
export default function UserListDialog({ title, emptyTitle, query, onClose }) {
  // A link in the list may lead to the page that's already open, so close it here
  // rather than count on the page changing
  const handleClick = (event) => {
    if (event.target.closest('a')) onClose();
  };

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs" aria-labelledby="user-list-title">
      <DialogTitle id="user-list-title" sx={{ pr: 7, fontWeight: 700 }}>
        {title}
      </DialogTitle>
      <IconButton
        aria-label="Close"
        onClick={onClose}
        sx={{ position: 'absolute', top: 12, right: 12 }}
      >
        <CloseIcon />
      </IconButton>
      <DialogContent dividers onClick={handleClick} sx={{ p: 0 }}>
        <UserList query={query} emptyTitle={emptyTitle} />
      </DialogContent>
    </Dialog>
  );
}

function UserList({ query, emptyTitle }) {
  const { followingIds } = usePeople();

  if (query.isPending) return <UserListItemSkeletons itemSx={itemSx} />;
  if (query.isError) return <ErrorState title="Couldn't load this list" query={query} />;
  if (query.users.length === 0) {
    return <EmptyState icon={<PeopleOutlinedIcon />} title={emptyTitle} />;
  }

  return query.users.map((user) => (
    <UserListItem
      key={user.id}
      user={user}
      isFollowing={followingIds.includes(user.id)}
      sx={itemSx}
    />
  ));
}
