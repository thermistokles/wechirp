import { Link as RouterLink } from 'react-router-dom';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { getErrorMessage, getFieldErrors } from '../api/errors';
import { useFormValidation } from '../hooks/useFormValidation';
import { useRequestPasswordReset } from '../queries/auth';
import { email } from '../utils/validators';
import { usePageTitle } from '../hooks/usePageTitle';

const rules = { email };

export default function ForgotPasswordPage() {
  usePageTitle('Reset your password');
  const resetRequest = useRequestPasswordReset();
  const { errors, fieldHandlers, validate } = useFormValidation(rules);
  const serverEmailError = getFieldErrors(resetRequest.error).email;
  const emailError = errors.email || serverEmailError;

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!validate(event.currentTarget)) return;
    const form = new FormData(event.currentTarget);
    resetRequest.mutate(form.get('email').trim());
  };

  return (
    <>
      <Typography component="h1" variant="h5" sx={{ fontWeight: 700 }}>
        Reset your password
      </Typography>

      {resetRequest.isSuccess ? (
        <Box sx={{ mt: 3, width: '100%' }}>
          <Alert severity="success">
            {resetRequest.data.detail} Check your inbox, and your spam folder too.
          </Alert>
          <Button component={RouterLink} to="/login" fullWidth variant="contained" sx={{ mt: 3 }}>
            Back to sign in
          </Button>
        </Box>
      ) : (
        <Box
          component="form"
          noValidate
          onSubmit={handleSubmit}
          onChange={() => resetRequest.isError && resetRequest.reset()}
          sx={{ mt: 1, width: '100%' }}
        >
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Enter the email address of your account and we&apos;ll send you a link to choose a new
            password.
          </Typography>
          {resetRequest.isError && !serverEmailError && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {getErrorMessage(resetRequest.error)}
            </Alert>
          )}
          <TextField
            margin="normal"
            required
            fullWidth
            id="email"
            label="Email address"
            name="email"
            type="email"
            autoComplete="email"
            autoFocus
            error={Boolean(emailError)}
            helperText={emailError}
            {...fieldHandlers('email')}
          />
          <Button
            type="submit"
            fullWidth
            variant="contained"
            disabled={resetRequest.isPending}
            sx={{ mt: 2, mb: 2 }}
          >
            {resetRequest.isPending ? 'Sending...' : 'Send reset link'}
          </Button>
          <Stack direction="row" sx={{ justifyContent: 'flex-end' }}>
            <Link component={RouterLink} to="/login" variant="body2">
              Back to sign in
            </Link>
          </Stack>
        </Box>
      )}
    </>
  );
}
