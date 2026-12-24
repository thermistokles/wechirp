import { createContext } from 'react';

// Value: { user, isAuthenticated, loggedOut, login, logout, updateUser }. Provided by AuthProvider, read with useAuth.
export const AuthContext = createContext(null);
