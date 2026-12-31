import { Navigate } from 'react-router-dom';

import { tokenStorage } from '../auth/tokenStorage';
import PageFallback from '../components/PageFallback';
import RouteError from '../components/RouteError';
import AuthLayout from '../layouts/AuthLayout';
import PublicLayout from '../layouts/PublicLayout';
import RootLayout from '../layouts/RootLayout';
import Landing from '../pages/Landing';
import { companyQuery } from '../queries/company';
import { feedPromotionsQuery } from '../queries/feedPromotions';
import { feedQueries, userPostsQuery } from '../queries/posts';
import { pricesQuery } from '../queries/prices';
import { promotionsQuery } from '../queries/promotions';
import { queryClient } from '../queries/queryClient';
import { recommendedUsersQuery } from '../queries/recommendations';
import { resultsQuery } from '../queries/results';
import { userQuery, usersQuery } from '../queries/users';
import { ADVERTISER, getAccountType, MEMBER } from '../utils/accountTypes';
import { getFeedName } from '../utils/feeds';
import ProtectedRoute from './ProtectedRoute';
import PublicOnlyRoute from './PublicOnlyRoute';

// Pages, and the logged-in app shell, are separate files downloaded the first time they're
// opened, so visitors on the landing or login page don't download the editor or the feed.
// The router's `lazy` downloads the files for all levels of a route at once (e.g. AppLayout
// and Dashboard), and keeps the current page on screen meanwhile (see RootLayout).
// The landing page is tiny and the usual first page, so it's in the main file.
const page = (load) => () => load().then((module) => ({ Component: module.default }));

// Route loaders start a page's requests while its code downloads, instead of after it
// renders. They don't wait for the answers: the pages show their own loading states.
// Logged-out visitors and accounts of the other type are redirected by ProtectedRoute, so
// there's nothing to load.
const prefetch =
  (queriesFor, accountType = MEMBER) =>
  ({ params, request }) => {
    if (tokenStorage.getAccess() && getAccountType(tokenStorage.getUser()) === accountType) {
      for (const query of queriesFor(params, new URL(request.url).searchParams)) {
        if (query.initialPageParam !== undefined) queryClient.prefetchInfiniteQuery(query);
        else queryClient.prefetchQuery(query);
      }
    }
    return null;
  };

export const routes = [
  {
    element: <RootLayout />,
    // Shown while the first page's code downloads
    hydrateFallbackElement: <PageFallback fullScreen />,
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
              { path: '/login', lazy: page(() => import('../pages/Login')) },
              { path: '/register', lazy: page(() => import('../pages/Register')) },
              {
                path: '/business/register',
                lazy: page(() => import('../pages/business/RegisterCompany')),
              },
            ],
          },
          // Open to everyone, so a reset link works whether or not someone is logged in
          { path: '/forgot-password', lazy: page(() => import('../pages/ForgotPassword')) },
          {
            path: '/reset-password/:uid/:token',
            lazy: page(() => import('../pages/ResetPassword')),
          },
        ],
      },
      {
        element: <ProtectedRoute accountType={MEMBER} />,
        children: [
          {
            lazy: page(() => import('../layouts/AppLayout')),
            // "Who to follow" is on every logged-in page
            loader: prefetch(() => [usersQuery, recommendedUsersQuery]),
            children: [
              {
                path: '/dashboard',
                lazy: page(() => import('../pages/Dashboard')),
                loader: prefetch((_params, search) => [
                  feedQueries[getFeedName(search)],
                  feedPromotionsQuery,
                ]),
              },
              { path: '/people', lazy: page(() => import('../pages/People')) },
              {
                path: '/users/:userId',
                lazy: page(() => import('../pages/Profile')),
                loader: prefetch(({ userId }) => [
                  userQuery(Number(userId)),
                  userPostsQuery(Number(userId)),
                ]),
              },
              { path: '/settings', lazy: page(() => import('../pages/Settings')) },
            ],
          },
        ],
      },
      {
        // The advertiser portal
        element: <ProtectedRoute accountType={ADVERTISER} />,
        children: [
          {
            path: '/business',
            lazy: page(() => import('../layouts/BusinessLayout')),
            loader: prefetch(() => [companyQuery], ADVERTISER),
            children: [
              {
                index: true,
                lazy: page(() => import('../pages/business/Overview')),
                loader: prefetch(() => [promotionsQuery, resultsQuery()], ADVERTISER),
              },
              {
                path: 'new',
                lazy: page(() => import('../pages/business/CreatePromotion')),
                loader: prefetch(() => [pricesQuery], ADVERTISER),
              },
              {
                path: 'edit/:promotionId',
                lazy: page(() => import('../pages/business/EditPromotion')),
                loader: prefetch(() => [promotionsQuery], ADVERTISER),
              },
              {
                path: 'prices',
                lazy: page(() => import('../pages/business/Prices')),
                loader: prefetch(() => [pricesQuery], ADVERTISER),
              },
              { path: 'company', lazy: page(() => import('../pages/business/Company')) },
            ],
          },
        ],
      },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
];
