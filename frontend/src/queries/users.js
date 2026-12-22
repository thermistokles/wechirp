import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getUsers, setFollow } from '../api/users';

export const userKeys = {
  all: ['users'],
};

export const useUsers = () => useQuery({ queryKey: userKeys.all, queryFn: getUsers });

export function useToggleFollow() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: setFollow,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: userKeys.all }),
  });
}
