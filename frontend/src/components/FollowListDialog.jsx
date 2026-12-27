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
import { useFollowList, usePeople } from '../queries/users';

const itemSx = { px: 2, py: 1.5 };

const TEXT = {
  following: { title: 'Following', empty: 'Not following anyone yet' },
  followers: { title: 'Followers', empty: 'No followers yet' },
};

// The users someone follows, or who follow them, over the page.
// type: 'following' or 'followers'
export default function FollowListDialog({ userId, type, onClose }) {
  const { title, empty } = TEXT[type];

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs" aria-labelledby="follow-list-title">
      <DialogTitle id="follow-list-title" sx={{ pr: 7, fontWeight: 700 }}>
        {title}
      </DialogTitle>
      <IconButton
        aria-label="Close"
        onClick={onClose}
        sx={{ position: 'absolute', top: 12, right: 12 }}
      >
        <CloseIcon />
      </IconButton>
      <DialogContent dividers sx={{ p: 0 }}>
        <FollowList userId={userId} type={type} emptyTitle={empty} />
      </DialogContent>
    </Dialog>
  );
}

function FollowList({ userId, type, emptyTitle }) {
  const query = useFollowList(userId, type);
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
