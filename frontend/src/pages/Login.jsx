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
import { useLogin } from '../queries/auth';

// After a successful login, PublicOnlyRoute redirects to the dashboard
export default function LoginPage() {
  const loginMutation = useLogin();
  // A message from the previous page, e.g. after resetting the password
  const notice = useLocation().state?.notice;

  const handleSubmit = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    loginMutation.mutate({
      username: form.get('username'),
      password: form.get('password'),
      remember: form.get('remember') === 'on',
    });
  };

  return (
    <>
      <Typography component="h1" variant="h5">
        Sign in
      </Typography>
      <Box component="form" onSubmit={handleSubmit} sx={{ mt: 1, width: '100%' }}>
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
        />
        <TextField
          margin="normal"
          required
          fullWidth
          name="password"
          label="Password"
          type="password"
          id="password"
          autoComplete="current-password"
        />
        <FormControlLabel
          control={<Checkbox name="remember" defaultChecked color="primary" />}
          label="Remember me"
        />
        <Button
          type="submit"
          fullWidth
          variant="contained"
          disabled={loginMutation.isPending}
          sx={{ mt: 3, mb: 2 }}
        >
          Sign in
        </Button>
        <Stack direction="row" sx={{ justifyContent: 'space-between', gap: 2 }}>
          <Link component={RouterLink} to="/forgot-password" variant="body2">
            Forgot password?
          </Link>
          <Link component={RouterLink} to="/register" variant="body2">
            Don&apos;t have an account? Sign up
          </Link>
        </Stack>
      </Box>
    </>
  );
}
