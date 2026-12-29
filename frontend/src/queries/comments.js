import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createComment, getComments } from '../api/comments';
import { countNewComment, refreshPosts } from './posts';

export const commentKeys = {
  all: ['comments'],
  byPost: (postId) => ['comments', postId],
};

export const useComments = (postId) =>
  useQuery({ queryKey: commentKeys.byPost(postId), queryFn: () => getComments(postId) });

export function useCreateComment(postId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (content) => createComment({ postId, content }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: commentKeys.byPost(postId) });
      // The post's comment count changes too
      countNewComment(queryClient, postId);
      refreshPosts(queryClient);
    },
  });
}
