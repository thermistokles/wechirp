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
  // True after the user logs out themselves, so ProtectedRoute sends them to the
  // landing page; an expired session goes to the login page instead
  const [loggedOut, setLoggedOut] = useState(false);

  // remember: keep the session after the browser is closed
  const login = useCallback(async ({ username, password, remember = true }) => {
    const session = await loginRequest({ username, password });
    tokenStorage.setSession(session, { remember });
    setUser(session.user);
    setLoggedOut(false);
    return session.user;
  }, []);

  const endSession = useCallback(
    ({ onPurpose }) => {
      tokenStorage.clear();
      setUser(null);
      setLoggedOut(onPurpose);
      // Don't show the previous user's data to the next one
      queryClient.clear();
    },
    [queryClient],
  );

  const logout = useCallback(() => endSession({ onPurpose: true }), [endSession]);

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
    setSessionExpiredHandler(() => endSession({ onPurpose: false }));
    return () => setSessionExpiredHandler(() => {});
  }, [endSession]);

  const value = useMemo(
    () => ({ user, isAuthenticated: Boolean(user), loggedOut, login, logout, updateUser }),
    [user, loggedOut, login, logout, updateUser],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}
