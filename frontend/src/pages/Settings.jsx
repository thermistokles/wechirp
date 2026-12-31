import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import FormHelperText from '@mui/material/FormHelperText';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { getErrorMessage, getFieldErrors } from '../api/errors';
import AvatarField from '../components/AvatarField';
import ErrorState from '../components/ErrorState';
import PageHeader from '../components/PageHeader';
import RichTextEditor from '../components/RichTextEditor';
import { AppearanceSection, PasswordSection, Section } from '../components/SettingsSections';
import { useFormValidation } from '../hooks/useFormValidation';
import { notify } from '../notifications/notify';
import { useCurrentUser, useUpdateAccount } from '../queries/account';
import { BIO_MAX_LENGTH, bioToHtml, getBioLength } from '../utils/bio';
import { email } from '../utils/validators';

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

// Profile picture, email and bio. The form appears once the account has loaded, so it starts with its values.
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
  return (
    <>
      <AvatarField account={accountQuery.data} />
      <ProfileForm account={accountQuery.data} />
    </>
  );
}

const profileRules = { email };

function ProfileForm({ account }) {
  const updateAccount = useUpdateAccount();
  const { errors, fieldHandlers, validate } = useFormValidation(profileRules);
  const [values, setValues] = useState({ email: account.email, bio: bioToHtml(account.bio) });

  const serverErrors = getFieldErrors(updateAccount.error);
  const changed = values.email.trim() !== account.email || values.bio !== bioToHtml(account.bio);
  const bioLength = getBioLength(values.bio);
  const bioTooLong = bioLength > BIO_MAX_LENGTH;
  const generalError =
    updateAccount.isError && !serverErrors.email && !serverErrors.bio
      ? getErrorMessage(updateAccount.error)
      : null;

  const handleChange = (name, value) => {
    setValues((prev) => ({ ...prev, [name]: value }));
    if (updateAccount.isError) updateAccount.reset();
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!validate(event.currentTarget) || bioTooLong) return;
    updateAccount.mutate(
      { email: values.email.trim(), bio: values.bio },
      {
        onSuccess: (saved) => {
          setValues({ email: saved.email, bio: bioToHtml(saved.bio) });
          notify('Your profile has been saved.', 'success');
        },
      },
    );
  };

  const emailError = errors.email || serverErrors.email;
  const bioError = bioTooLong ? `Use ${BIO_MAX_LENGTH} characters or fewer` : serverErrors.bio;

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
          onChange={(event) => handleChange('email', event.target.value)}
          onBlur={fieldHandlers('email').onBlur}
          error={Boolean(emailError)}
          helperText={emailError || 'Used for password reset emails. Only you can see it.'}
        />
        <BioField
          value={values.bio}
          onChange={(html) => handleChange('bio', html)}
          error={bioError}
          length={bioLength}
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

// The rich-text editor, framed to look like the text fields around it
function BioField({ value, onChange, error, length }) {
  return (
    <Box>
      <Typography
        variant="body2"
        color={error ? 'error' : 'text.secondary'}
        aria-hidden
        sx={{ mb: 0.5 }}
      >
        Bio
      </Typography>
      <Box
        sx={{
          px: 1.75,
          pb: 0.5,
          border: 1,
          borderColor: error ? 'error.main' : 'divider',
          borderRadius: 1,
          '&:focus-within': { borderColor: error ? 'error.main' : 'primary.main' },
        }}
      >
        <RichTextEditor
          value={value}
          onChange={onChange}
          label="Bio"
          placeholder="Tell people about yourself"
          inlineOnly
          inputProps={{
            'aria-describedby': 'bio-help',
            'aria-invalid': error ? 'true' : 'false',
          }}
        />
      </Box>
      <FormHelperText id="bio-help" error={Boolean(error)} sx={{ mx: 1.75 }}>
        {error && `${error} · `}
        {`${length}/${BIO_MAX_LENGTH} · Shown on your profile`}
      </FormHelperText>
    </Box>
  );
}
