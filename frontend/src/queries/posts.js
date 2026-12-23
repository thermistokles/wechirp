import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createPost, getPosts, setPostLike } from '../api/posts';

export const postKeys = {
  all: ['posts'],
};

export const usePosts = () => useQuery({ queryKey: postKeys.all, queryFn: getPosts });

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
