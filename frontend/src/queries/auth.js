import { useMutation } from '@tanstack/react-query';
import { confirmPasswordReset, register, requestPasswordReset } from '../api/auth';
import { useAuth } from '../auth/useAuth';

// These forms show their errors themselves, so no snackbar
const meta = { inlineError: true };

// Variables: { username, password, remember }
export function useLogin() {
  const { login } = useAuth();
  return useMutation({ mutationFn: login, meta });
}

// Variables: { username, email, password }
export function useRegister() {
  const { login } = useAuth();
  return useMutation({
    meta,
    mutationFn: async ({ username, email, password }) => {
      await register({ username, email, password });
      // Registering returns no tokens, so log in with the same details
      await login({ username, password });
    },
  });
}

// Variables: email
export const useRequestPasswordReset = () =>
  useMutation({ mutationFn: requestPasswordReset, meta });

// Variables: { uid, token, password }
export const useConfirmPasswordReset = () =>
  useMutation({ mutationFn: confirmPasswordReset, meta });
