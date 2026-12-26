import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { changePassword, getCurrentUser, updateCurrentUser } from '../api/account';
import { deleteAvatar, uploadAvatar } from '../api/media';
import { useAuth } from '../auth/useAuth';
import { commentKeys } from './comments';
import { postKeys } from './posts';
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

// The profile picture is shown next to everything the user wrote, so refresh that too
function useAvatarMutation(mutationFn) {
  const queryClient = useQueryClient();
  const { updateUser } = useAuth();
  return useMutation({
    mutationFn,
    onSuccess: (account) => {
      queryClient.setQueryData(accountKey, account);
      [userKeys.all, postKeys.all, commentKeys.all].forEach((queryKey) =>
        queryClient.invalidateQueries({ queryKey }),
      );
      updateUser({ avatar: account.avatar });
    },
  });
}

// Variables: the image file
export const useUploadAvatar = () => useAvatarMutation(uploadAvatar);

export const useDeleteAvatar = () => useAvatarMutation(deleteAvatar);

// Variables: { currentPassword, newPassword }
export const useChangePassword = () => useMutation({ mutationFn: changePassword, meta });
