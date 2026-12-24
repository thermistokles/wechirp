import { useRouteError } from 'react-router-dom';
import Button from '@mui/material/Button';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutlineOutlined';

import EmptyState from './EmptyState';

// Pages load their code when first opened (see routes/routes.jsx). That fails when the connection
// drops, or after a new version is deployed and the old files are gone: reloading fixes both.
export default function RouteError() {
  const error = useRouteError();
  const isLoadError =
    error instanceof TypeError && /dynamically imported module|import/i.test(error.message);

  return (
    <EmptyState
      icon={<ErrorOutlineIcon />}
      title={isLoadError ? "Couldn't load this page" : 'Something went wrong'}
      description={
        isLoadError
          ? 'Check your connection, then reload the page.'
          : 'Reload the page to try again.'
      }
      action={
        <Button variant="contained" onClick={() => window.location.reload()}>
          Reload
        </Button>
      }
      sx={{ minHeight: '100dvh', justifyContent: 'center' }}
    />
  );
}
