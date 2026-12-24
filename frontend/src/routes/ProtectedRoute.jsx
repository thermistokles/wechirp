import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';

// Only for logged-in users. Others go to /login and come back here after logging in,
// except right after logging out, which goes to the landing page.
export default function ProtectedRoute() {
  const { isAuthenticated, loggedOut } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    if (loggedOut) return <Navigate to="/" replace />;
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  return <Outlet />;
}
