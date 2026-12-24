import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { changePassword, getCurrentUser, updateCurrentUser } from '../api/account';
import { useAuth } from '../auth/useAuth';
import { userKeys } from './users';

// The settings forms show their errors themselves, so no snackbar
const meta = { inlineError: true };

const accountKey = [...userKeys.all, 'me'];

export const useCurrentUser = () => useQuery({ queryKey: accountKey, queryFn: getCurrentUser });

export function useUpdateAccount() {
  const queryClient = useQueryClient();
  const { updateUser } = useAuth();
  return useMutation({
    mutationFn: updateCurrentUser,
    meta,
    onSuccess: (account) => {
      queryClient.setQueryData(accountKey, account);
      // Profiles show the bio
      queryClient.invalidateQueries({ queryKey: userKeys.all });
      updateUser({ email: account.email });
    },
  });
}

// Variables: { currentPassword, newPassword }
export const useChangePassword = () => useMutation({ mutationFn: changePassword, meta });
