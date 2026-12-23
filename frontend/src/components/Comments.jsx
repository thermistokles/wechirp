import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';

import Comment from './Comment';
import Composer from './Composer';
import { useComments, useCreateComment } from '../queries/comments';

export default function Comments({ postId }) {
  const { data: comments = [] } = useComments(postId);
  const createComment = useCreateComment(postId);

  return (
    <Box sx={{ mt: 2 }}>
      <Composer
        placeholder="Write a comment..."
        submitLabel="Comment"
        onSubmit={createComment.mutateAsync}
        isSubmitting={createComment.isPending}
      />
      <Stack spacing={1.5} sx={{ mt: 2 }}>
        {comments.map((comment) => (
          <Comment key={comment.id} comment={comment} />
        ))}
      </Stack>
    </Box>
  );
}
