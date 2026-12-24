import Alert from '@mui/material/Alert';
import Snackbar from '@mui/material/Snackbar';

import { dismiss, useNotifications } from '../notifications/notify';

// Shows the snackbar messages one at a time, oldest first
export default function Notifications() {
  const [current] = useNotifications();
  if (!current) return null;

  const close = (event, reason) => {
    // A click elsewhere on the page shouldn't hide an error before it's read
    if (reason !== 'clickaway') dismiss(current.id);
  };

  return (
    <Snackbar
      key={current.id}
      open
      autoHideDuration={6000}
      onClose={close}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
    >
      <Alert severity={current.severity} variant="filled" onClose={close} sx={{ width: '100%' }}>
        {current.message}
      </Alert>
    </Snackbar>
  );
}
