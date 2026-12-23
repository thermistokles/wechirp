import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import Composer from '../components/Composer';
import Post from '../components/Post';
import { useAuth } from '../auth/useAuth';
import { useCreatePost, usePosts } from '../queries/posts';

export default function Dashboard() {
  const { user } = useAuth();
  const { data: posts = [] } = usePosts();
  const createPost = useCreatePost();

  return (
    <Box sx={{ maxWidth: 600, mx: 'auto' }}>
      <Typography variant="h5" component="h1" gutterBottom>
        Welcome, {user.username}
      </Typography>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Composer
            placeholder="What's happening?"
            submitLabel="Post"
            onSubmit={createPost.mutateAsync}
            isSubmitting={createPost.isPending}
          />
        </CardContent>
      </Card>

      <Stack spacing={2}>
        {posts.map((post) => (
          <Post key={post.id} post={post} />
        ))}
      </Stack>
    </Box>
  );
}
