import Box from '@mui/material/Box';

import Composer from '../components/Composer';
import PageHeader from '../components/PageHeader';
import Post from '../components/Post';
import { useCreatePost, usePosts } from '../queries/posts';

export default function Dashboard() {
  const { data: posts = [] } = usePosts();
  const createPost = useCreatePost();

  return (
    <>
      <PageHeader title="Home" />

      <Box sx={{ px: 2, py: 1.5, borderBottom: 1, borderColor: 'divider' }}>
        <Composer
          placeholder="What's happening?"
          submitLabel="Post"
          pendingLabel="Posting..."
          onSubmit={createPost.mutateAsync}
          isSubmitting={createPost.isPending}
        />
      </Box>

      {posts.map((post) => (
        <Post key={post.id} post={post} />
      ))}
    </>
  );
}
