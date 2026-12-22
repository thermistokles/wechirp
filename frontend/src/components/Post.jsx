import { useState } from 'react';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import CommentIcon from '@mui/icons-material/Comment';
import ThumbUpAltIcon from '@mui/icons-material/ThumbUpAlt';

import AuthorHeader from './AuthorHeader';
import Comments from './Comments';
import { useAuth } from '../auth/useAuth';
import { useToggleLike } from '../queries/posts';

export default function Post({ post }) {
  const { id, content, user, likes, comment_count: commentCount, created_at: createdAt } = post;
  const { user: currentUser } = useAuth();
  const toggleLike = useToggleLike();
  const [showComments, setShowComments] = useState(false);

  const isLiked = likes.includes(currentUser.id);

  const handleLike = () => {
    toggleLike.mutate({ postId: id, userId: currentUser.id, liked: !isLiked });
  };

  return (
    <Card component="article">
      <CardContent>
        <AuthorHeader username={user.username} date={createdAt} />
        <Typography variant="body2" sx={{ mt: 2 }}>
          {content}
        </Typography>

        <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', mt: 1 }}>
          <IconButton
            aria-label={isLiked ? 'Unlike' : 'Like'}
            aria-pressed={isLiked}
            color={isLiked ? 'primary' : 'default'}
            onClick={handleLike}
            disabled={toggleLike.isPending}
          >
            <ThumbUpAltIcon fontSize="small" />
          </IconButton>
          <Typography component="span" variant="body2">
            {likes.length}
          </Typography>

          <IconButton
            aria-label="Comments"
            aria-expanded={showComments}
            onClick={() => setShowComments((shown) => !shown)}
            sx={{ ml: 2 }}
          >
            <CommentIcon fontSize="small" />
          </IconButton>
          <Typography component="span" variant="body2">
            {commentCount}
          </Typography>
        </Stack>

        {showComments && <Comments postId={id} />}
      </CardContent>
    </Card>
  );
}
