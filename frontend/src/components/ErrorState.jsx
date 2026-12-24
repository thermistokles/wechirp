import Button from '@mui/material/Button';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutlineOutlined';

import EmptyState from './EmptyState';
import { getErrorMessage } from '../api/errors';

// Shown in place of content that failed to load, with a button to try again.
// query: the useQuery result.
export default function ErrorState({ title = "Couldn't load this", query, sx }) {
  return (
    <EmptyState
      icon={<ErrorOutlineIcon />}
      title={title}
      description={getErrorMessage(query.error)}
      action={
        <Button variant="outlined" onClick={() => query.refetch()} disabled={query.isFetching}>
          {query.isFetching ? 'Trying again...' : 'Try again'}
        </Button>
      }
      sx={sx}
    />
  );
}
