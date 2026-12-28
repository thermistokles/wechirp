import UserListDialog from './UserListDialog';
import { useFollowList } from '../queries/users';

const TEXT = {
  following: { title: 'Following', emptyTitle: 'Not following anyone yet' },
  followers: { title: 'Followers', emptyTitle: 'No followers yet' },
};

// The users someone follows, or who follow them.
// type: 'following' or 'followers'
export default function FollowListDialog({ userId, type, onClose }) {
  return <UserListDialog {...TEXT[type]} query={useFollowList(userId, type)} onClose={onClose} />;
}
