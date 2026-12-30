import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { getErrorMessage, getFieldErrors } from '../../api/errors';
import CompanyTypeField from '../../components/CompanyTypeField';
import ErrorState from '../../components/ErrorState';
import { AppearanceSection, PasswordSection, Section } from '../../components/SettingsSections';
import { usePageTitle } from '../../hooks/usePageTitle';
import { notify } from '../../notifications/notify';
import { useCompany, useUpdateCompany } from '../../queries/company';

// The advertiser's company, and the settings of their account
export default function Company() {
  usePageTitle('Company');
  return (
    <>
      <Typography variant="h4" component="h1" sx={{ fontWeight: 700, mb: 3 }}>
        Company
      </Typography>
      <Card sx={{ maxWidth: 640, '& > section:last-of-type': { borderBottom: 0 } }}>
        <Section id="company-details" title="Details">
          <CompanyDetails />
        </Section>
        <Section id="appearance-settings" title="Appearance">
          <AppearanceSection />
        </Section>
        <Section id="password-settings" title="Change password">
          <PasswordSection />
        </Section>
      </Card>
    </>
  );
}

// The form appears once the company has loaded, so it starts with its values
function CompanyDetails() {
  const query = useCompany();

  if (query.isPending) {
    return (
      <Stack spacing={2} role="status" aria-label="Loading your company">
        <Skeleton variant="rounded" height={56} />
        <Skeleton variant="rounded" height={56} />
      </Stack>
    );
  }
  if (query.isError) {
    return <ErrorState title="Couldn't load your company" query={query} sx={{ py: 2 }} />;
  }
  return <CompanyForm company={query.data} />;
}

function CompanyForm({ company }) {
  const updateCompany = useUpdateCompany();
  const [name, setName] = useState(company.name);
  const [companyType, setCompanyType] = useState(company.company_type);

  const newName = name.trim();
  const changed = newName !== company.name || companyType !== company.company_type;
  const serverErrors = getFieldErrors(updateCompany.error);
  const nameError = newName ? serverErrors.name : 'Enter your company name';
  const generalError =
    updateCompany.isError && !serverErrors.name && !serverErrors.company_type
      ? getErrorMessage(updateCompany.error)
      : null;

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!newName) return;
    updateCompany.mutate(
      { name: newName, company_type: companyType },
      {
        onSuccess: (saved) => {
          setName(saved.name);
          notify('Your company has been saved.', 'success');
        },
      },
    );
  };

  return (
    <Box component="form" noValidate onSubmit={handleSubmit}>
      <Stack spacing={2}>
        <TextField
          id="company-name"
          label="Company name"
          required
          fullWidth
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            updateCompany.reset();
          }}
          error={Boolean(nameError)}
          helperText={nameError || 'People see this on your ads'}
          slotProps={{ htmlInput: { maxLength: 100 } }}
        />
        <CompanyTypeField
          id="company-type"
          required
          fullWidth
          value={companyType}
          onChange={(event) => {
            setCompanyType(event.target.value);
            updateCompany.reset();
          }}
          error={Boolean(serverErrors.company_type)}
          helperText={serverErrors.company_type || 'This affects what your ads will cost'}
        />
      </Stack>
      {generalError && (
        <Typography color="error" variant="body2" role="alert" sx={{ mt: 2 }}>
          {generalError}
        </Typography>
      )}
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 2 }}>
        <Button
          type="submit"
          variant="contained"
          disabled={!changed || !newName || updateCompany.isPending}
        >
          {updateCompany.isPending ? 'Saving...' : 'Save'}
        </Button>
      </Box>
    </Box>
  );
}
