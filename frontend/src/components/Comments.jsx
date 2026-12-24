import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import Comment from './Comment';
import Composer from './Composer';
import { useComments, useCreateComment } from '../queries/comments';

// Shown under a post when its comments are opened: a reply box, then the comments
export default function Comments({ postId }) {
  const commentsQuery = useComments(postId);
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
      <Box sx={{ mt: 2 }}>
        <CommentList query={commentsQuery} />
      </Box>
    </Box>
  );
}

function CommentList({ query }) {
  if (query.isPending) {
    return (
      <Stack role="status" aria-label="Loading replies" spacing={1.5}>
        {[0, 1].map((index) => (
          <Box key={index} sx={{ display: 'flex', gap: 1.5 }}>
            <Skeleton variant="circular" width={32} height={32} sx={{ flexShrink: 0 }} />
            <Box sx={{ flexGrow: 1 }}>
              <Skeleton width="30%" />
              <Skeleton width="70%" />
            </Box>
          </Box>
        ))}
      </Stack>
    );
  }

  if (query.isError) {
    return (
      <Typography variant="body2" color="text.secondary">
        Couldn&apos;t load the replies.{' '}
        <Button size="small" onClick={() => query.refetch()} disabled={query.isFetching}>
          Try again
        </Button>
      </Typography>
    );
  }

  if (query.data.length === 0) {
    return (
      <Typography variant="body2" color="text.secondary">
        No replies yet. Be the first to reply.
      </Typography>
    );
  }

  return (
    <Stack spacing={1.5}>
      {query.data.map((comment) => (
        <Comment key={comment.id} comment={comment} />
      ))}
    </Stack>
  );
}
