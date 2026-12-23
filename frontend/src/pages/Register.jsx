import { useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { getErrorMessage, getFieldErrors } from '../api/errors';
import { useRegister } from '../queries/auth';

const SERVER_FIELDS = ['username', 'email', 'password'];

// After registering, the user is logged in and PublicOnlyRoute redirects to the dashboard
export default function RegisterPage() {
  const registerMutation = useRegister();
  const [passwordMismatch, setPasswordMismatch] = useState(false);

  const serverErrors = getFieldErrors(registerMutation.error);
  const hasFieldError = SERVER_FIELDS.some((field) => serverErrors[field]);
  const generalError =
    registerMutation.isError && !hasFieldError ? getErrorMessage(registerMutation.error) : null;

  const handleSubmit = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = form.get('password');

    const mismatch = password !== form.get('confirmPassword');
    setPasswordMismatch(mismatch);
    if (mismatch) return;

    registerMutation.mutate({
      username: form.get('username').trim(),
      email: form.get('email').trim(),
      password,
    });
  };

  // Common props for each field: shows its server error, if any
  const fieldProps = (name) => ({
    name,
    id: name,
    required: true,
    fullWidth: true,
    error: Boolean(serverErrors[name]),
    helperText: serverErrors[name],
  });

  return (
    <>
      <Typography component="h1" variant="h5">
        Sign up
      </Typography>
      <Box component="form" onSubmit={handleSubmit} sx={{ mt: 3, width: '100%' }}>
        {generalError && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {generalError}
          </Alert>
        )}
        <Stack spacing={2}>
          <TextField
            {...fieldProps('username')}
            label="Username"
            autoComplete="username"
            autoFocus
          />
          <TextField
            {...fieldProps('email')}
            label="Email address"
            type="email"
            autoComplete="email"
          />
          <TextField
            {...fieldProps('password')}
            label="Password"
            type="password"
            autoComplete="new-password"
          />
          <TextField
            name="confirmPassword"
            id="confirmPassword"
            required
            fullWidth
            label="Confirm password"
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
          disabled={registerMutation.isPending}
          sx={{ mt: 3, mb: 2 }}
        >
          Sign up
        </Button>
        <Stack direction="row" sx={{ justifyContent: 'flex-end' }}>
          <Link component={RouterLink} to="/login" variant="body2">
            Already have an account? Sign in
          </Link>
        </Stack>
      </Box>
    </>
  );
}
