import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';
import { homePath } from '../utils/accountTypes';

// For login and register. Logged-in users go to the page they came from, or their home page.
export default function PublicOnlyRoute() {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();

  if (isAuthenticated) {
    return <Navigate to={location.state?.from?.pathname ?? homePath(user)} replace />;
  }
  return <Outlet />;
}
