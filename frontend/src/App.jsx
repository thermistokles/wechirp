import { lazy, Suspense } from 'react';
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom';

import PageFallback from './components/PageFallback';
import RouteError from './components/RouteError';
import AuthLayout from './layouts/AuthLayout';
import PublicLayout from './layouts/PublicLayout';
import ProtectedRoute from './routes/ProtectedRoute';
import PublicOnlyRoute from './routes/PublicOnlyRoute';

// Each page, and the logged-in app shell, is its own chunk, downloaded the first time
// it's opened. Visitors on the landing or login page don't download the editor or the
// feed. The layouts show <PageFallback> (via Suspense) while a page loads.
const AppLayout = lazy(() => import('./layouts/AppLayout'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPassword'));
const Landing = lazy(() => import('./pages/Landing'));
const LoginPage = lazy(() => import('./pages/Login'));
const People = lazy(() => import('./pages/People'));
const Profile = lazy(() => import('./pages/Profile'));
const RegisterPage = lazy(() => import('./pages/Register'));
const ResetPasswordPage = lazy(() => import('./pages/ResetPassword'));
const Settings = lazy(() => import('./pages/Settings'));

const router = createBrowserRouter([
  {
    // Shown if a page's code can't be downloaded, or a page crashes
    errorElement: <RouteError />,
    children: [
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
            element: (
              <Suspense fallback={<PageFallback fullScreen />}>
                <AppLayout />
              </Suspense>
            ),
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
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
