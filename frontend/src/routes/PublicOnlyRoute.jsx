import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';

// For login and register. Logged-in users go to the page they came from, or the dashboard.
export default function PublicOnlyRoute() {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (isAuthenticated) {
    return <Navigate to={location.state?.from?.pathname ?? '/dashboard'} replace />;
  }
  return <Outlet />;
}
