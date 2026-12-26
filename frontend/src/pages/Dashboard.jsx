import { Link as RouterLink } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ChatBubbleOutlineOutlined from '@mui/icons-material/ChatBubbleOutlineOutlined';

import Composer from '../components/Composer';
import EmptyState from '../components/EmptyState';
import PageHeader from '../components/PageHeader';
import PostList from '../components/PostList';
import { useCreatePost, usePosts } from '../queries/posts';

export default function Dashboard() {
  const postsQuery = usePosts();
  const createPost = useCreatePost();

  return (
    <>
      <PageHeader title="Home" />

      <Box sx={{ px: 2, py: 1.5, borderBottom: 1, borderColor: 'divider' }}>
        <Composer
          placeholder="What's happening?"
          submitLabel="Post"
          pendingLabel="Posting..."
          onSubmit={(content, media) => createPost.mutateAsync({ content, media })}
          allowPhotos
          isSubmitting={createPost.isPending}
        />
      </Box>

      <PostList
        query={postsQuery}
        emptyState={
          <EmptyState
            icon={<ChatBubbleOutlineOutlined />}
            title="No posts yet"
            description="Write the first one above, or find some people to follow."
            action={
              <Button component={RouterLink} to="/people" variant="outlined">
                Find people
              </Button>
            }
          />
        }
      />
    </>
  );
}
