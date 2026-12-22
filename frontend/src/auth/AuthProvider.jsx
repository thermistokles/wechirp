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

  const login = useCallback(async (credentials) => {
    const session = await loginRequest(credentials);
    tokenStorage.setSession(session);
    setUser(session.user);
    return session.user;
  }, []);

  const logout = useCallback(() => {
    tokenStorage.clear();
    setUser(null);
    // Don't show the previous user's data to the next one
    queryClient.clear();
  }, [queryClient]);

  // Log out when the API can no longer refresh the session
  useEffect(() => {
    setSessionExpiredHandler(logout);
    return () => setSessionExpiredHandler(() => {});
  }, [logout]);

  const value = useMemo(
    () => ({ user, isAuthenticated: Boolean(user), login, logout }),
    [user, login, logout],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}
