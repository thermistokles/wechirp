import ErrorState from './ErrorState';
import Post from './Post';
import PostSkeletons from './PostSkeleton';

// A list of posts from a useQuery result: placeholders while loading, an error
// with a retry button if it failed, `emptyState` if there are no posts.
export default function PostList({ query, emptyState }) {
  if (query.isPending) return <PostSkeletons />;
  if (query.isError) return <ErrorState title="Couldn't load posts" query={query} />;
  if (query.data.length === 0) return emptyState;

  return query.data.map((post) => <Post key={post.id} post={post} />);
}
