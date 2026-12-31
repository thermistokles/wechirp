import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import DarkModeOutlined from '@mui/icons-material/DarkModeOutlined';
import LightModeOutlined from '@mui/icons-material/LightModeOutlined';
import SettingsBrightnessOutlined from '@mui/icons-material/SettingsBrightnessOutlined';

import PasswordField from './PasswordField';
import { getErrorMessage, getFieldErrors } from '../api/errors';
import { useFormValidation } from '../hooks/useFormValidation';
import { useThemeMode } from '../hooks/useThemeMode';
import { notify } from '../notifications/notify';
import { useChangePassword } from '../queries/account';
import { matches, MIN_PASSWORD_LENGTH, newPassword, required } from '../utils/validators';

// Parts of the settings that members and advertisers both have

export function Section({ id, title, children }) {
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

const THEME_OPTIONS = [
  { value: 'system', label: 'System', Icon: SettingsBrightnessOutlined },
  { value: 'light', label: 'Light', Icon: LightModeOutlined },
  { value: 'dark', label: 'Dark', Icon: DarkModeOutlined },
];

export function AppearanceSection() {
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

export function PasswordSection() {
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
