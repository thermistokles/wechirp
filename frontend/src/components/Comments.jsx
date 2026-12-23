import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';

import Comment from './Comment';
import Composer from './Composer';
import { useComments, useCreateComment } from '../queries/comments';

// Shown under a post when its comments are opened: a reply box, then the comments
export default function Comments({ postId }) {
  const { data: comments = [] } = useComments(postId);
  const createComment = useCreateComment(postId);

  return (
    <Box sx={{ mt: 1.5 }}>
      <Composer
        placeholder="Write a reply..."
        submitLabel="Reply"
        pendingLabel="Replying..."
        avatarSize={32}
        onSubmit={createComment.mutateAsync}
        isSubmitting={createComment.isPending}
      />
      {comments.length > 0 && (
        <Stack spacing={1.5} sx={{ mt: 2 }}>
          {comments.map((comment) => (
            <Comment key={comment.id} comment={comment} />
          ))}
        </Stack>
      )}
    </Box>
  );
}
