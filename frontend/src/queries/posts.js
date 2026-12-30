import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { createPost, getPosts, setPostLike } from '../api/posts';
import { getRecommendedPosts } from '../api/recommendations';
import { useAuth } from '../auth/useAuth';
import { userKeys } from './users';

// `all` covers both feeds and every profile's posts. After a new post or comment, use
// refreshPosts instead of invalidating it.
export const postKeys = {
  all: ['posts'],
  forYou: ['posts', 'for-you'],
  following: ['posts', 'following'],
  byUser: (userId) => ['posts', 'user', userId],
};

// Posts load a page at a time: data.pages is [{ posts, nextCursor }, ...].
// Use fetchNextPage() and hasNextPage to load more.
const postPages = (queryKey, getPage) => ({
  queryKey,
  queryFn: ({ pageParam }) => getPage({ cursor: pageParam }),
  initialPageParam: null,
  getNextPageParam: (lastPage) => lastPage.nextCursor,
});

// Also used by the route loaders, to start loading while the page's code downloads
export const feedQueries = {
  // Ranked for the current user
  'for-you': postPages(postKeys.forYou, getRecommendedPosts),
  // Newest first, from followed users and the current user
  following: postPages(postKeys.following, (page) => getPosts({ ...page, feed: 'following' })),
};
export const userPostsQuery = (userId) =>
  postPages(postKeys.byUser(userId), (page) => getPosts({ ...page, userId }));

// feed: 'for-you' or 'following'
export const useFeed = (feed) => useInfiniteQuery(feedQueries[feed]);

export const useUserPosts = (userId) => useInfiniteQuery(userPostsQuery(userId));

// Loads the lists of posts again, except "For you": that could get a new ranking, which would
// move the posts around while someone is reading.
export function refreshPosts(queryClient) {
  queryClient.invalidateQueries({
    queryKey: postKeys.all,
    predicate: ({ queryKey }) => queryKey[1] !== postKeys.forYou[1],
  });
}

// Shows a new comment in the comment count of a post
export function countNewComment(queryClient, postId) {
  updatePostEverywhere(queryClient, postId, (post) => ({
    ...post,
    comment_count: post.comment_count + 1,
  }));
}

export function useCreatePost() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: createPost,
    onSuccess: () => {
      refreshPosts(queryClient);
      // The post count on the user's own profile
      queryClient.invalidateQueries({ queryKey: userKeys.detail(user.id) });
    },
  });
}

// Applies `update` to the post with this id in every loaded list of posts.
// Other posts keep the same objects, so memoized Post components don't re-render.
function updatePostEverywhere(queryClient, postId, update) {
  queryClient.setQueriesData({ queryKey: postKeys.all }, (data) => {
    if (!data) return data;
    return {
      ...data,
      pages: data.pages.map((page) => ({
        ...page,
        posts: page.posts.map((post) => (post.id === postId ? update(post) : post)),
      })),
    };
  });
}

const withLike = (userId, liked) => (post) => ({
  ...post,
  likes: liked
    ? [...post.likes.filter((id) => id !== userId), userId]
    : post.likes.filter((id) => id !== userId),
});

// Variables: liked (true to like, false to unlike).
// The heart and count change at once; if the request fails they change back.
export function useToggleLike(postId) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: (liked) => setPostLike({ postId, liked }),
    // Quick clicks on the same post are sent one after another, in order
    scope: { id: `like-${postId}` },
    onMutate: async (liked) => {
      // A refetch already on its way would overwrite the change with old data, so stop it
      const wasRefetching = queryClient.isFetching({ queryKey: postKeys.all }) > 0;
      await queryClient.cancelQueries({ queryKey: postKeys.all });
      updatePostEverywhere(queryClient, postId, withLike(user.id, liked));
      return { wasRefetching };
    },
    onError: (_error, liked) => {
      updatePostEverywhere(queryClient, postId, withLike(user.id, !liked));
    },
    onSettled: (_data, error, _liked, context) => {
      // After a failure the post may have changed elsewhere, so ask the server.
      // Also redo a refetch that was stopped above (e.g. the one after a new post).
      if (error || context?.wasRefetching) {
        queryClient.invalidateQueries({ queryKey: postKeys.all });
      }
    },
  });
}
