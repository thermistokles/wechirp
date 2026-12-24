import { useState } from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutlineOutlined';
import FavoriteIcon from '@mui/icons-material/Favorite';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';

import ActionButton from './ActionButton';
import AuthorLine from './AuthorLine';
import Comments from './Comments';
import RichText from './RichText';
import UserAvatar from './UserAvatar';
import { AvatarLink } from './UserLink';
import { useAuth } from '../auth/useAuth';
import { useToggleLike } from '../queries/posts';

const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

export default function Post({ post }) {
  const { id, content, user, likes, comment_count: commentCount, created_at: createdAt } = post;
  const { user: currentUser } = useAuth();
  const toggleLike = useToggleLike();
  const [showComments, setShowComments] = useState(false);

  const isLiked = likes.includes(currentUser.id);

  return (
    <Box
      component="article"
      aria-label={`Post by ${user.username}`}
      sx={{
        display: 'flex',
        gap: 1.5,
        px: 2,
        py: 1.5,
        borderBottom: 1,
        borderColor: 'divider',
        transition: 'background-color 150ms',
        '&:hover': { bgcolor: 'action.hover' },
      }}
    >
      <AvatarLink userId={user.id}>
        <UserAvatar username={user.username} />
      </AvatarLink>

      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <AuthorLine user={user} date={createdAt} />
        <RichText html={content} sx={{ mt: 0.5 }} />

        <Stack direction="row" spacing={3} sx={{ mt: 1, ml: -1 }}>
          <ActionButton
            icon={<ChatBubbleOutlineIcon fontSize="small" />}
            count={commentCount}
            active={showComments}
            activeColor="primary.main"
            aria-label={`${showComments ? 'Hide' : 'Show'} comments (${plural(commentCount, 'comment')})`}
            aria-expanded={showComments}
            onClick={() => setShowComments((shown) => !shown)}
          />
          <ActionButton
            icon={
              isLiked ? <FavoriteIcon fontSize="small" /> : <FavoriteBorderIcon fontSize="small" />
            }
            count={likes.length}
            active={isLiked}
            activeColor="error.main"
            aria-label={`${isLiked ? 'Unlike' : 'Like'} (${plural(likes.length, 'like')})`}
            aria-pressed={isLiked}
            onClick={() => toggleLike.mutate({ postId: id, liked: !isLiked })}
            disabled={toggleLike.isPending}
          />
        </Stack>

        {showComments && <Comments postId={id} />}
      </Box>
    </Box>
  );
}
