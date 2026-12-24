// Renders components or the whole app the way main.jsx does, inside a memory router
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider } from '@mui/material/styles';
import { QueryClientProvider } from '@tanstack/react-query';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';

import { AuthProvider } from '../auth/AuthProvider';
import { tokenStorage } from '../auth/tokenStorage';
import Notifications from '../components/Notifications';
import { queryClient } from '../queries/queryClient';
import { routes } from '../routes/routes';
import { theme } from '../theme';

export const alice = { id: 1, username: 'alice', email: 'alice@example.com' };
export const bob = { id: 2, username: 'bob', email: 'bob@example.com' };

// Stores a session as a login would, before rendering
export function logIn(user = alice) {
  tokenStorage.setSession({ access: 'access-1', refresh: 'refresh-1', user });
}

function Providers({ children }) {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          {children}
          <Notifications />
        </AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

// The whole app at `path`. Returns the router too, to check where it ended up.
export function renderApp(path = '/') {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  const user = userEvent.setup();
  return { user, router, ...render(<RouterProvider router={router} />, { wrapper: Providers }) };
}

// One component, with a router around it for its links
export function renderWithProviders(ui) {
  const router = createMemoryRouter([{ path: '*', element: ui }]);
  const user = userEvent.setup();
  return { user, ...render(<RouterProvider router={router} />, { wrapper: Providers }) };
}
