import { useState } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { getErrorMessage, getFieldErrors } from '../api/errors';
import { useConfirmPasswordReset } from '../queries/auth';

// Opened from the link in the reset email: /reset-password/:uid/:token
export default function ResetPasswordPage() {
  const { uid, token } = useParams();
  const navigate = useNavigate();
  const resetConfirm = useConfirmPasswordReset();
  const [passwordMismatch, setPasswordMismatch] = useState(false);

  const fieldErrors = getFieldErrors(resetConfirm.error);
  const linkError = fieldErrors.token;
  const passwordError = fieldErrors.new_password;
  const otherError =
    resetConfirm.isError && !linkError && !passwordError
      ? getErrorMessage(resetConfirm.error)
      : null;

  const handleSubmit = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = form.get('password');

    const mismatch = password !== form.get('confirmPassword');
    setPasswordMismatch(mismatch);
    if (mismatch) return;

    resetConfirm.mutate(
      { uid, token, password },
      {
        onSuccess: (data) => navigate('/login', { replace: true, state: { notice: data.detail } }),
      },
    );
  };

  return (
    <>
      <Typography component="h1" variant="h5">
        Choose a new password
      </Typography>
      <Box component="form" onSubmit={handleSubmit} sx={{ mt: 3, width: '100%' }}>
        {linkError && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {linkError}{' '}
            <Link component={RouterLink} to="/forgot-password">
              Request a new link
            </Link>
          </Alert>
        )}
        {otherError && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {otherError}
          </Alert>
        )}
        <Stack spacing={2}>
          <TextField
            required
            fullWidth
            id="password"
            name="password"
            label="New password"
            type="password"
            autoComplete="new-password"
            autoFocus
            error={Boolean(passwordError)}
            helperText={passwordError}
          />
          <TextField
            required
            fullWidth
            id="confirmPassword"
            name="confirmPassword"
            label="Confirm new password"
            type="password"
            autoComplete="new-password"
            error={passwordMismatch}
            helperText={passwordMismatch ? 'Passwords do not match' : undefined}
          />
        </Stack>
        <Button
          type="submit"
          fullWidth
          variant="contained"
          disabled={resetConfirm.isPending}
          sx={{ mt: 3, mb: 2 }}
        >
          Reset password
        </Button>
      </Box>
    </>
  );
}
