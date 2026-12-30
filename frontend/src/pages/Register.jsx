import { Link as RouterLink } from 'react-router-dom';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { getErrorMessage, getFieldErrors } from '../api/errors';
import PasswordField from '../components/PasswordField';
import { useFormValidation } from '../hooks/useFormValidation';
import { useRegister } from '../queries/auth';
import { email, matches, MIN_PASSWORD_LENGTH, newPassword, username } from '../utils/validators';
import { usePageTitle } from '../hooks/usePageTitle';

const SERVER_FIELDS = ['username', 'email', 'password'];

const rules = {
  username,
  email,
  password: newPassword,
  confirmPassword: matches('password'),
};

// After registering, the user is logged in and PublicOnlyRoute redirects to the dashboard
export default function RegisterPage() {
  usePageTitle('Create your account');
  const registerMutation = useRegister();
  const { errors, fieldHandlers, validate } = useFormValidation(rules);

  const serverErrors = getFieldErrors(registerMutation.error);
  const hasFieldError = SERVER_FIELDS.some((field) => serverErrors[field]);
  const generalError =
    registerMutation.isError && !hasFieldError ? getErrorMessage(registerMutation.error) : null;

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!validate(event.currentTarget)) return;

    const form = new FormData(event.currentTarget);
    registerMutation.mutate({
      username: form.get('username').trim(),
      email: form.get('email').trim(),
      password: form.get('password'),
    });
  };

  // Typing again hides the server's errors from the last attempt
  const clearServerErrors = () => {
    if (registerMutation.isError) registerMutation.reset();
  };

  // Common props for each field: the browser check's error first, then the server's
  const fieldProps = (name, hint) => {
    const message = errors[name] || serverErrors[name];
    return {
      name,
      id: name,
      required: true,
      fullWidth: true,
      error: Boolean(message),
      helperText: message || hint,
      ...fieldHandlers(name),
    };
  };

  return (
    <>
      <Typography component="h1" variant="h5" sx={{ fontWeight: 700 }}>
        Create your account
      </Typography>
      <Box
        component="form"
        noValidate
        onSubmit={handleSubmit}
        onChange={clearServerErrors}
        sx={{ mt: 3, width: '100%' }}
      >
        {generalError && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {generalError}
          </Alert>
        )}
        <Stack spacing={2}>
          <TextField
            {...fieldProps('username', 'Letters, numbers and @ . + - _')}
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
          <PasswordField
            {...fieldProps('password', `At least ${MIN_PASSWORD_LENGTH} characters`)}
            label="Password"
            autoComplete="new-password"
          />
          <PasswordField
            {...fieldProps('confirmPassword')}
            label="Confirm password"
            autoComplete="new-password"
          />
        </Stack>
        <Button
          type="submit"
          fullWidth
          variant="contained"
          size="large"
          disabled={registerMutation.isPending}
          sx={{ mt: 3, mb: 2 }}
        >
          {registerMutation.isPending ? 'Creating account...' : 'Sign up'}
        </Button>
        <Typography variant="body2" sx={{ textAlign: 'center' }}>
          Already have an account?{' '}
          <Link component={RouterLink} to="/login">
            Sign in
          </Link>
        </Typography>
        <Typography variant="body2" sx={{ textAlign: 'center', mt: 1 }}>
          Want to advertise?{' '}
          <Link component={RouterLink} to="/business/register">
            Create a company account
          </Link>
        </Typography>
      </Box>
    </>
  );
}
