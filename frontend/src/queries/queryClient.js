import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';

import { getErrorMessage } from '../api/errors';
import { notify } from '../notifications/notify';

// An expired session logs the user out (see utils/api.js), so it needs no message
const isSessionError = (error) => error?.response?.status === 401;

export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error, query) => {
      // A first load that fails shows an error state on the page instead.
      // A refresh that fails keeps the old data on screen and says so here.
      if (query.state.data === undefined || isSessionError(error)) return;
      notify(getErrorMessage(error, "Couldn't refresh. Showing what was loaded before."));
    },
  }),
  mutationCache: new MutationCache({
    onError: (error, _variables, _context, mutation) => {
      // Forms that show errors themselves opt out with meta: { inlineError: true }
      if (mutation.options.meta?.inlineError || isSessionError(error)) return;
      notify(getErrorMessage(error));
    },
  }),
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});
