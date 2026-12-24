import { Link as RouterLink, useLocation } from 'react-router-dom';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { getErrorMessage } from '../api/errors';
import PasswordField from '../components/PasswordField';
import { useFormValidation } from '../hooks/useFormValidation';
import { useLogin } from '../queries/auth';
import { required } from '../utils/validators';
import { usePageTitle } from '../hooks/usePageTitle';

const rules = { username: required('Username'), password: required('Password') };

// After a successful login, PublicOnlyRoute redirects to the dashboard
export default function LoginPage() {
  usePageTitle('Sign in');
  const loginMutation = useLogin();
  const { errors, fieldHandlers, validate } = useFormValidation(rules);
  // A message from the previous page, e.g. after resetting the password
  const notice = useLocation().state?.notice;

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!validate(event.currentTarget)) return;

    const form = new FormData(event.currentTarget);
    loginMutation.mutate({
      username: form.get('username').trim(),
      password: form.get('password'),
      remember: form.get('remember') === 'on',
    });
  };

  // Typing again hides the error from the last attempt
  const clearServerError = () => {
    if (loginMutation.isError) loginMutation.reset();
  };

  return (
    <>
      <Typography component="h1" variant="h5" sx={{ fontWeight: 700 }}>
        Sign in to WeChirp
      </Typography>
      <Box
        component="form"
        noValidate
        onSubmit={handleSubmit}
        onChange={clearServerError}
        sx={{ mt: 1, width: '100%' }}
      >
        {notice && !loginMutation.isError && (
          <Alert severity="success" sx={{ mt: 2 }}>
            {notice}
          </Alert>
        )}
        {loginMutation.isError && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {getErrorMessage(loginMutation.error)}
          </Alert>
        )}
        <TextField
          margin="normal"
          required
          fullWidth
          id="username"
          label="Username"
          name="username"
          autoComplete="username"
          autoFocus
          error={Boolean(errors.username)}
          helperText={errors.username}
          {...fieldHandlers('username')}
        />
        <PasswordField
          margin="normal"
          required
          fullWidth
          name="password"
          label="Password"
          id="password"
          autoComplete="current-password"
          error={Boolean(errors.password)}
          helperText={errors.password}
          {...fieldHandlers('password')}
        />
        <Stack
          direction="row"
          sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}
        >
          <FormControlLabel
            control={<Checkbox name="remember" defaultChecked color="primary" />}
            label="Remember me"
          />
          <Link component={RouterLink} to="/forgot-password" variant="body2">
            Forgot password?
          </Link>
        </Stack>
        <Button
          type="submit"
          fullWidth
          variant="contained"
          size="large"
          disabled={loginMutation.isPending}
          sx={{ mt: 2, mb: 2 }}
        >
          {loginMutation.isPending ? 'Signing in...' : 'Sign in'}
        </Button>
        <Typography variant="body2" sx={{ textAlign: 'center' }}>
          Don&apos;t have an account?{' '}
          <Link component={RouterLink} to="/register">
            Sign up
          </Link>
        </Typography>
      </Box>
    </>
  );
}
