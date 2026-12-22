import { createContext } from 'react';

// Value: { user, isAuthenticated, login, logout }. Provided by AuthProvider, read with useAuth.
export const AuthContext = createContext(null);
