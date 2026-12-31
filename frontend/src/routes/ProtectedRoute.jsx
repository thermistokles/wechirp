import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';
import { getAccountType, homePath } from '../utils/accountTypes';

// Only for logged-in users with this type of account. Others go to /login and come back here
// after logging in, except right after logging out, which goes to the landing page.
// Accounts of another type go to their own part of the app.
export default function ProtectedRoute({ accountType }) {
  const { user, isAuthenticated, loggedOut } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    if (loggedOut) return <Navigate to="/" replace />;
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  if (getAccountType(user) !== accountType) return <Navigate to={homePath(user)} replace />;
  return <Outlet />;
}
