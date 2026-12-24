import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { createPost, getPosts, setPostLike } from '../api/posts';
import { useAuth } from '../auth/useAuth';
import { userKeys } from './users';

// Invalidating `all` refreshes the feed and every profile's posts
export const postKeys = {
  all: ['posts'],
  feed: ['posts', 'feed'],
  byUser: (userId) => ['posts', 'user', userId],
};

// Posts load a page at a time: data.pages is [{ posts, nextCursor }, ...].
// Use fetchNextPage() and hasNextPage to load more.
const postPages = (queryKey, userId) => ({
  queryKey,
  queryFn: ({ pageParam }) => getPosts({ userId, cursor: pageParam }),
  initialPageParam: null,
  getNextPageParam: (lastPage) => lastPage.nextCursor,
});

// Also used by the route loaders, to start loading while the page's code downloads
export const feedQuery = postPages(postKeys.feed);
export const userPostsQuery = (userId) => postPages(postKeys.byUser(userId), userId);

export const usePosts = () => useInfiniteQuery(feedQuery);

export const useUserPosts = (userId) => useInfiniteQuery(userPostsQuery(userId));

export function useCreatePost() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: createPost,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: postKeys.all });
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
