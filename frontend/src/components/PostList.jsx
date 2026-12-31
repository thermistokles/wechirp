import { Fragment, useEffect, useRef } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';

import ErrorState from './ErrorState';
import FeedPromotion from './FeedPromotion';
import Post from './Post';
import PostSkeletons from './PostSkeleton';

const POSTS_PER_PROMOTION = 8;

// The ad below the post at this index, if there is one: each ad once, after every 8 posts
const getPromotion = (promotions, index) =>
  (index + 1) % POSTS_PER_PROMOTION === 0
    ? promotions[(index + 1) / POSTS_PER_PROMOTION - 1]
    : undefined;

// A list of posts from a useInfiniteQuery result (useFeed, useUserPosts): placeholders
// while loading, an error with a retry button if it failed, `emptyState` if there are no posts.
// promotions: ads to show between the posts.
// The next page loads when the end of the list scrolls into view.
export default function PostList({ query, emptyState, promotions = [] }) {
  if (query.isPending) return <PostSkeletons />;
  if (query.isError) return <ErrorState title="Couldn't load posts" query={query} />;

  // Each post once: if "For you" is ranked again between two pages, a post can be in both
  const allPosts = query.data.pages.flatMap((page) => page.posts);
  const posts = [...new Map(allPosts.map((post) => [post.id, post])).values()];
  if (posts.length === 0) return emptyState;

  return (
    <>
      {posts.map((post, index) => {
        const promotion = getPromotion(promotions, index);
        return (
          <Fragment key={post.id}>
            <Post post={post} />
            {promotion && <FeedPromotion promotion={promotion} />}
          </Fragment>
        );
      })}
      {query.hasNextPage && <LoadMore query={query} />}
    </>
  );
}

// Loads the next page when it comes near the viewport. It's also a button, for keyboard
// users and in case the automatic loading fails.
function LoadMore({ query }) {
  const ref = useRef(null);
  const { fetchNextPage, isFetchingNextPage, isFetchNextPageError } = query;

  useEffect(() => {
    // After a failure, wait for a click rather than retrying in a loop
    if (isFetchNextPageError) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) fetchNextPage({ cancelRefetch: false });
      },
      // Start a little before the end of the list is reached
      { rootMargin: '400px 0px' },
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [fetchNextPage, isFetchNextPageError]);

  return (
    <Box ref={ref} sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
      {isFetchingNextPage ? (
        <CircularProgress size={28} aria-label="Loading more posts" />
      ) : (
        <Button onClick={() => fetchNextPage()}>
          {isFetchNextPageError ? "Couldn't load more. Try again" : 'Show more posts'}
        </Button>
      )}
    </Box>
  );
}
