import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { login as loginRequest } from '../api/auth';
import { setSessionExpiredHandler } from '../utils/api';
import { AuthContext } from './AuthContext';
import { tokenStorage } from './tokenStorage';

const getStoredUser = () => (tokenStorage.getAccess() ? tokenStorage.getUser() : null);

export function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState(getStoredUser);

  // remember: keep the session after the browser is closed
  const login = useCallback(async ({ username, password, remember = true }) => {
    const session = await loginRequest({ username, password });
    tokenStorage.setSession(session, { remember });
    setUser(session.user);
    return session.user;
  }, []);

  const logout = useCallback(() => {
    tokenStorage.clear();
    setUser(null);
    // Don't show the previous user's data to the next one
    queryClient.clear();
  }, [queryClient]);

  // Merges changed account details (e.g. a new email) into the stored user
  const updateUser = useCallback((changes) => {
    setUser((current) => {
      const next = { ...current, ...changes };
      tokenStorage.setUser(next);
      return next;
    });
  }, []);

  // Log out when the API can no longer refresh the session
  useEffect(() => {
    setSessionExpiredHandler(logout);
    return () => setSessionExpiredHandler(() => {});
  }, [logout]);

  const value = useMemo(
    () => ({ user, isAuthenticated: Boolean(user), login, logout, updateUser }),
    [user, login, logout, updateUser],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}
