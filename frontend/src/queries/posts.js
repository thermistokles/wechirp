import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createPost, getPosts, setPostLike } from '../api/posts';

// Invalidating `all` refreshes the feed and every profile's posts
export const postKeys = {
  all: ['posts'],
  feed: ['posts', 'feed'],
  byUser: (userId) => ['posts', 'user', userId],
};

export const usePosts = () => useQuery({ queryKey: postKeys.feed, queryFn: () => getPosts() });

export const useUserPosts = (userId) =>
  useQuery({ queryKey: postKeys.byUser(userId), queryFn: () => getPosts(userId) });

export function useCreatePost() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createPost,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: postKeys.all }),
  });
}

export function useToggleLike() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: setPostLike,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: postKeys.all }),
  });
}
