import { useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { getErrorMessage, getFieldErrors } from '../../api/errors';
import CompanyTypeField from '../../components/CompanyTypeField';
import PasswordField from '../../components/PasswordField';
import { useFormValidation } from '../../hooks/useFormValidation';
import { useRegisterCompany } from '../../queries/company';
import {
  email,
  matches,
  MIN_PASSWORD_LENGTH,
  newPassword,
  required,
  username,
} from '../../utils/validators';
import { usePageTitle } from '../../hooks/usePageTitle';

const SERVER_FIELDS = ['company_name', 'company_type', 'username', 'email', 'password'];

const rules = {
  company_name: required('Company name'),
  company_type: (value) => (value ? undefined : 'Choose what your company is about'),
  username,
  email,
  password: newPassword,
  confirmPassword: matches('password'),
};

// A new advertiser account. Afterwards it's logged in and PublicOnlyRoute opens the portal.
export default function RegisterCompany() {
  usePageTitle('Create a company account');
  const registerMutation = useRegisterCompany();
  const [companyType, setCompanyType] = useState('');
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
      companyName: form.get('company_name').trim(),
      companyType: form.get('company_type'),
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

  const typeError = (!companyType && errors.company_type) || serverErrors.company_type;

  return (
    <>
      <Typography component="h1" variant="h5" sx={{ fontWeight: 700 }}>
        Create a company account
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
            {...fieldProps('company_name', 'People see this on your ads')}
            label="Company name"
            autoComplete="organization"
            autoFocus
            slotProps={{ htmlInput: { maxLength: 100 } }}
          />
          <CompanyTypeField
            // A select isn't checked again by the form's change handlers, so its own value decides
            // whether the browser check's error still counts
            name="company_type"
            id="company_type"
            required
            fullWidth
            error={Boolean(typeError)}
            helperText={typeError || 'This affects what your ads will cost'}
            value={companyType}
            onChange={(event) => {
              setCompanyType(event.target.value);
              clearServerErrors();
            }}
          />
          <TextField
            {...fieldProps('username', 'For signing in. Letters, numbers and @ . + - _')}
            label="Username"
            autoComplete="username"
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
          Not advertising?{' '}
          <Link component={RouterLink} to="/register">
            Create a normal account
          </Link>
        </Typography>
      </Box>
    </>
  );
}
