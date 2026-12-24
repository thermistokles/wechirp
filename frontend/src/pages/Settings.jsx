import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import DarkModeOutlined from '@mui/icons-material/DarkModeOutlined';
import LightModeOutlined from '@mui/icons-material/LightModeOutlined';
import SettingsBrightnessOutlined from '@mui/icons-material/SettingsBrightnessOutlined';

import { getErrorMessage, getFieldErrors } from '../api/errors';
import ErrorState from '../components/ErrorState';
import PageHeader from '../components/PageHeader';
import PasswordField from '../components/PasswordField';
import { useFormValidation } from '../hooks/useFormValidation';
import { useThemeMode } from '../hooks/useThemeMode';
import { notify } from '../notifications/notify';
import { useChangePassword, useCurrentUser, useUpdateAccount } from '../queries/account';
import {
  email,
  matches,
  maxLength,
  MIN_PASSWORD_LENGTH,
  newPassword,
  required,
} from '../utils/validators';

const BIO_MAX_LENGTH = 160;

export default function Settings() {
  return (
    <>
      <PageHeader title="Settings" />
      <Section id="profile-settings" title="Profile">
        <ProfileSection />
      </Section>
      <Section id="appearance-settings" title="Appearance">
        <AppearanceSection />
      </Section>
      <Section id="password-settings" title="Change password">
        <PasswordSection />
      </Section>
    </>
  );
}

function Section({ id, title, children }) {
  return (
    <Box
      component="section"
      aria-labelledby={id}
      sx={{ px: 2, py: 3, borderBottom: 1, borderColor: 'divider' }}
    >
      <Typography id={id} variant="h6" component="h2" sx={{ fontWeight: 700, mb: 2 }}>
        {title}
      </Typography>
      {children}
    </Box>
  );
}

// Email and bio. The form appears once the account has loaded, so it starts with its values.
function ProfileSection() {
  const accountQuery = useCurrentUser();

  if (accountQuery.isPending) {
    return (
      <Stack spacing={2} role="status" aria-label="Loading your profile">
        <Skeleton variant="rounded" height={56} />
        <Skeleton variant="rounded" height={100} />
      </Stack>
    );
  }
  if (accountQuery.isError) {
    return <ErrorState title="Couldn't load your profile" query={accountQuery} sx={{ py: 2 }} />;
  }
  return <ProfileForm account={accountQuery.data} />;
}

const profileRules = { email, bio: maxLength(BIO_MAX_LENGTH) };

function ProfileForm({ account }) {
  const updateAccount = useUpdateAccount();
  const { errors, fieldHandlers, validate } = useFormValidation(profileRules);
  const [values, setValues] = useState({ email: account.email, bio: account.bio });

  const serverErrors = getFieldErrors(updateAccount.error);
  const changed = values.email.trim() !== account.email || values.bio !== account.bio;
  const generalError =
    updateAccount.isError && !serverErrors.email && !serverErrors.bio
      ? getErrorMessage(updateAccount.error)
      : null;

  const handleChange = (event) => {
    setValues((prev) => ({ ...prev, [event.target.name]: event.target.value }));
    if (updateAccount.isError) updateAccount.reset();
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!validate(event.currentTarget)) return;
    updateAccount.mutate(
      { email: values.email.trim(), bio: values.bio },
      {
        onSuccess: (saved) => {
          setValues({ email: saved.email, bio: saved.bio });
          notify('Your profile has been saved.', 'success');
        },
      },
    );
  };

  const emailError = errors.email || serverErrors.email;
  const bioError = errors.bio || serverErrors.bio;

  return (
    <Box component="form" noValidate onSubmit={handleSubmit}>
      <Stack spacing={2}>
        {/* Read-only rather than disabled: disabled text is too faint to read */}
        <TextField
          id="username"
          label="Username"
          value={account.username}
          fullWidth
          helperText="Usernames can't be changed."
          slotProps={{ input: { readOnly: true } }}
        />
        <TextField
          id="email"
          name="email"
          label="Email address"
          type="email"
          autoComplete="email"
          required
          fullWidth
          value={values.email}
          onChange={handleChange}
          onBlur={fieldHandlers('email').onBlur}
          error={Boolean(emailError)}
          helperText={emailError || 'Used for password reset emails. Only you can see it.'}
        />
        <TextField
          id="bio"
          name="bio"
          label="Bio"
          multiline
          minRows={3}
          fullWidth
          value={values.bio}
          onChange={(event) => {
            handleChange(event);
            fieldHandlers('bio').onChange(event);
          }}
          error={Boolean(bioError)}
          helperText={bioError || `${values.bio.length}/${BIO_MAX_LENGTH} · Shown on your profile`}
        />
      </Stack>
      {generalError && (
        <Typography color="error" variant="body2" role="alert" sx={{ mt: 2 }}>
          {generalError}
        </Typography>
      )}
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 2 }}>
        <Button type="submit" variant="contained" disabled={!changed || updateAccount.isPending}>
          {updateAccount.isPending ? 'Saving...' : 'Save'}
        </Button>
      </Box>
    </Box>
  );
}

const THEME_OPTIONS = [
  { value: 'system', label: 'System', Icon: SettingsBrightnessOutlined },
  { value: 'light', label: 'Light', Icon: LightModeOutlined },
  { value: 'dark', label: 'Dark', Icon: DarkModeOutlined },
];

function AppearanceSection() {
  const { mode, setMode } = useThemeMode();

  return (
    <>
      <Typography id="theme-label" variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
        Theme. &quot;System&quot; follows your device&apos;s light or dark setting.
      </Typography>
      <ToggleButtonGroup
        exclusive
        value={mode}
        onChange={(event, value) => value && setMode(value)}
        aria-labelledby="theme-label"
        sx={{ '& .MuiToggleButton-root': { px: 2, gap: 1, textTransform: 'none' } }}
      >
        {THEME_OPTIONS.map(({ value, label, Icon }) => (
          <ToggleButton key={value} value={value}>
            <Icon fontSize="small" aria-hidden />
            {label}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
    </>
  );
}

const passwordRules = {
  currentPassword: required('Current password'),
  newPassword,
  confirmPassword: matches('newPassword'),
};

function PasswordSection() {
  const changePassword = useChangePassword();
  const { errors, fieldHandlers, validate, reset } = useFormValidation(passwordRules);

  const serverErrors = getFieldErrors(changePassword.error);
  const generalError =
    changePassword.isError && !serverErrors.current_password && !serverErrors.new_password
      ? getErrorMessage(changePassword.error)
      : null;

  const handleSubmit = (event) => {
    event.preventDefault();
    const formElement = event.currentTarget;
    if (!validate(formElement)) return;

    const form = new FormData(formElement);
    changePassword.mutate(
      { currentPassword: form.get('currentPassword'), newPassword: form.get('newPassword') },
      {
        onSuccess: (data) => {
          formElement.reset();
          reset();
          notify(data.detail, 'success');
        },
      },
    );
  };

  const fieldProps = (name, serverName, hint) => {
    const message = errors[name] || serverErrors[serverName];
    return {
      id: name,
      name,
      required: true,
      fullWidth: true,
      error: Boolean(message),
      helperText: message || hint,
      ...fieldHandlers(name),
    };
  };

  return (
    <Box
      component="form"
      noValidate
      onSubmit={handleSubmit}
      onChange={() => changePassword.isError && changePassword.reset()}
    >
      {/* Lets password managers know which account this is for */}
      <input type="text" name="username" autoComplete="username" hidden readOnly />
      <Stack spacing={2}>
        <PasswordField
          {...fieldProps('currentPassword', 'current_password')}
          label="Current password"
          autoComplete="current-password"
        />
        <PasswordField
          {...fieldProps(
            'newPassword',
            'new_password',
            `At least ${MIN_PASSWORD_LENGTH} characters`,
          )}
          label="New password"
          autoComplete="new-password"
        />
        <PasswordField
          {...fieldProps('confirmPassword')}
          label="Confirm new password"
          autoComplete="new-password"
        />
      </Stack>
      {generalError && (
        <Typography color="error" variant="body2" role="alert" sx={{ mt: 2 }}>
          {generalError}
        </Typography>
      )}
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 2 }}>
        <Button type="submit" variant="contained" disabled={changePassword.isPending}>
          {changePassword.isPending ? 'Changing...' : 'Change password'}
        </Button>
      </Box>
    </Box>
  );
}
