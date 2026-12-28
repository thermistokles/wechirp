import UserListDialog from './UserListDialog';
import { useUsersByIds } from '../queries/users';

// The users who liked a post. userIds: the post's `likes`
export default function LikesDialog({ userIds, onClose }) {
  return (
    <UserListDialog
      title="Liked by"
      emptyTitle="No likes yet"
      query={useUsersByIds(userIds)}
      onClose={onClose}
    />
  );
}
