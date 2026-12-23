import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getUsers, setFollow } from '../api/users';
import { useAuth } from '../auth/useAuth';

export const userKeys = {
  all: ['users'],
};

export const useUsers = () => useQuery({ queryKey: userKeys.all, queryFn: getUsers });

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
