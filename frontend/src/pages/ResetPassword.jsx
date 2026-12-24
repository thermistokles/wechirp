import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { getErrorMessage, getFieldErrors } from '../api/errors';
import PasswordField from '../components/PasswordField';
import { useFormValidation } from '../hooks/useFormValidation';
import { useConfirmPasswordReset } from '../queries/auth';
import { matches, MIN_PASSWORD_LENGTH, newPassword } from '../utils/validators';
import { usePageTitle } from '../hooks/usePageTitle';

const rules = { password: newPassword, confirmPassword: matches('password') };

// Opened from the link in the reset email: /reset-password/:uid/:token
export default function ResetPasswordPage() {
  usePageTitle('Choose a new password');
  const { uid, token } = useParams();
  const navigate = useNavigate();
  const resetConfirm = useConfirmPasswordReset();
  const { errors, fieldHandlers, validate } = useFormValidation(rules);

  const fieldErrors = getFieldErrors(resetConfirm.error);
  const linkError = fieldErrors.token;
  const passwordError = fieldErrors.new_password;
  const otherError =
    resetConfirm.isError && !linkError && !passwordError
      ? getErrorMessage(resetConfirm.error)
      : null;

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!validate(event.currentTarget)) return;
    const password = new FormData(event.currentTarget).get('password');

    resetConfirm.mutate(
      { uid, token, password },
      {
        onSuccess: (data) => navigate('/login', { replace: true, state: { notice: data.detail } }),
      },
    );
  };

  return (
    <>
      <Typography component="h1" variant="h5" sx={{ fontWeight: 700 }}>
        Choose a new password
      </Typography>
      <Box
        component="form"
        noValidate
        onSubmit={handleSubmit}
        onChange={() => resetConfirm.isError && resetConfirm.reset()}
        sx={{ mt: 3, width: '100%' }}
      >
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
          <PasswordField
            required
            fullWidth
            id="password"
            name="password"
            label="New password"
            autoComplete="new-password"
            autoFocus
            error={Boolean(errors.password || passwordError)}
            helperText={
              errors.password || passwordError || `At least ${MIN_PASSWORD_LENGTH} characters`
            }
            {...fieldHandlers('password')}
          />
          <PasswordField
            required
            fullWidth
            id="confirmPassword"
            name="confirmPassword"
            label="Confirm new password"
            autoComplete="new-password"
            error={Boolean(errors.confirmPassword)}
            helperText={errors.confirmPassword}
            {...fieldHandlers('confirmPassword')}
          />
        </Stack>
        <Button
          type="submit"
          fullWidth
          variant="contained"
          disabled={resetConfirm.isPending}
          sx={{ mt: 3, mb: 2 }}
        >
          {resetConfirm.isPending ? 'Saving...' : 'Reset password'}
        </Button>
      </Box>
    </>
  );
}
