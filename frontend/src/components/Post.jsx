import { memo, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutlineOutlined';
import FavoriteIcon from '@mui/icons-material/Favorite';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';

import ActionButton from './ActionButton';
import AuthorLine from './AuthorLine';
import Comments from './Comments';
import LikesDialog from './LikesDialog';
import PostMedia from './PostMedia';
import RichText from './RichText';
import UserAvatar from './UserAvatar';
import { AvatarLink } from './UserLink';
import { useAuth } from '../auth/useAuth';
import { useToggleLike } from '../queries/posts';

// Memoized: a like or a new page of posts gives only the changed posts new objects
// (see queries/posts.js), so the rest of the feed doesn't re-render
function Post({ post }) {
  const {
    id,
    content,
    media,
    user,
    likes,
    comment_count: commentCount,
    created_at: createdAt,
  } = post;
  const { user: currentUser } = useAuth();
  const toggleLike = useToggleLike(id);
  const [showComments, setShowComments] = useState(false);
  const [showLikes, setShowLikes] = useState(false);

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
        <UserAvatar username={user.username} src={user.avatar} />
      </AvatarLink>

      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <AuthorLine user={user} date={createdAt} />
        {content && <RichText html={content} sx={{ mt: 0.5 }} />}
        {media?.length > 0 && <PostMedia media={media} />}

        <Stack direction="row" spacing={3} sx={{ mt: 1, ml: -1 }}>
          <ActionButton
            icon={<ChatBubbleOutlineIcon fontSize="small" />}
            count={commentCount}
            active={showComments}
            activeColor="primary.main"
            label="Comments"
            noun={commentCount === 1 ? 'comment' : 'comments'}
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
            label="Like"
            noun={likes.length === 1 ? 'like' : 'likes'}
            aria-pressed={isLiked}
            // The heart changes at once, so the button stays enabled; clicks are sent in order
            onClick={() => toggleLike.mutate(!isLiked)}
          />
          {likes.length > 0 && (
            <Button
              size="small"
              aria-haspopup="dialog"
              onClick={() => setShowLikes(true)}
              sx={{ px: 1, fontWeight: 400, color: 'text.secondary' }}
            >
              View likes
            </Button>
          )}
        </Stack>

        {showComments && <Comments postId={id} />}
        {showLikes && <LikesDialog userIds={likes} onClose={() => setShowLikes(false)} />}
      </Box>
    </Box>
  );
}

export default memo(Post);
