import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getUser, getUsers, setFollow } from '../api/users';
import { useAuth } from '../auth/useAuth';

// Invalidating `all` refreshes the list and every profile (follower counts)
export const userKeys = {
  all: ['users'],
  list: ['users', 'list'],
  detail: (userId) => ['users', 'detail', userId],
};

export const useUsers = () => useQuery({ queryKey: userKeys.list, queryFn: getUsers });

export const useUser = (userId) =>
  useQuery({
    queryKey: userKeys.detail(userId),
    queryFn: () => getUser(userId),
    // A missing user won't appear by asking again
    retry: (failureCount, error) => error.response?.status !== 404 && failureCount < 1,
  });

// The other users, and the ids of those the current user follows.
// The login response has no follow list, so it's read from the current user's entry.
export function usePeople() {
  const { user: currentUser } = useAuth();
  const query = useUsers();
  const users = query.data ?? [];

  const followingIds = users.find((user) => user.id === currentUser.id)?.following ?? [];
  const people = users.filter((user) => user.id !== currentUser.id);

  return { ...query, people, followingIds };
}

export function useToggleFollow() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: setFollow,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: userKeys.all }),
  });
}
