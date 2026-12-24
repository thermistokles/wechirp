import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom';

import AppLayout from './layouts/AppLayout';
import AuthLayout from './layouts/AuthLayout';
import PublicLayout from './layouts/PublicLayout';
import Dashboard from './pages/Dashboard';
import ForgotPasswordPage from './pages/ForgotPassword';
import Landing from './pages/Landing';
import LoginPage from './pages/Login';
import People from './pages/People';
import Profile from './pages/Profile';
import RegisterPage from './pages/Register';
import ResetPasswordPage from './pages/ResetPassword';
import Settings from './pages/Settings';
import ProtectedRoute from './routes/ProtectedRoute';
import PublicOnlyRoute from './routes/PublicOnlyRoute';

const router = createBrowserRouter([
  {
    path: '/',
    element: <PublicLayout />,
    children: [
      // Logged-in users are sent to the dashboard
      { element: <PublicOnlyRoute />, children: [{ index: true, element: <Landing /> }] },
    ],
  },
  {
    element: <AuthLayout />,
    children: [
      {
        // Logged-in users are sent to the dashboard
        element: <PublicOnlyRoute />,
        children: [
          { path: '/login', element: <LoginPage /> },
          { path: '/register', element: <RegisterPage /> },
        ],
      },
      // Open to everyone, so a reset link works whether or not someone is logged in
      { path: '/forgot-password', element: <ForgotPasswordPage /> },
      { path: '/reset-password/:uid/:token', element: <ResetPasswordPage /> },
    ],
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { path: '/dashboard', element: <Dashboard /> },
          { path: '/people', element: <People /> },
          { path: '/users/:userId', element: <Profile /> },
          { path: '/settings', element: <Settings /> },
        ],
      },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
