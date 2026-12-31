import { useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import MenuItem from '@mui/material/MenuItem';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import AddIcon from '@mui/icons-material/Add';
import CampaignOutlinedIcon from '@mui/icons-material/CampaignOutlined';

import EmptyState from '../../components/EmptyState';
import ErrorState from '../../components/ErrorState';
import PromotionList from '../../components/PromotionList';
import Results from '../../components/Results';
import { usePageTitle } from '../../hooks/usePageTitle';
import { usePromotions } from '../../queries/promotions';
import { useResults } from '../../queries/results';

const ALL = 'all';

// The advertiser's home page: how their ads do, and the ads themselves
export default function Overview() {
  usePageTitle('Overview');
  const query = usePromotions();

  return (
    <>
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 2,
          mb: 3,
        }}
      >
        <Typography variant="h4" component="h1" sx={{ fontWeight: 700 }}>
          Overview
        </Typography>
        {query.data?.length > 0 && <CreateButton />}
      </Box>
      <Content query={query} />
    </>
  );
}

function CreateButton() {
  return (
    <Button component={RouterLink} to="/business/new" variant="contained" startIcon={<AddIcon />}>
      Create ad
    </Button>
  );
}

function Content({ query }) {
  if (query.isPending) {
    return <Skeleton variant="rounded" height={240} role="status" aria-label="Loading your ads" />;
  }
  if (query.isError) {
    return (
      <Card>
        <ErrorState title="Couldn't load your ads" query={query} />
      </Card>
    );
  }
  if (query.data.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={<CampaignOutlinedIcon />}
          title="No ads yet"
          description="Write a short text, add a link, and send it in for review."
          action={<CreateButton />}
        />
      </Card>
    );
  }
  return <Ads promotions={query.data} />;
}

function Ads({ promotions }) {
  const [days, setDays] = useState(30);
  const [chosenId, setChosenId] = useState(null);
  // Back to all ads when the chosen one is deleted
  const promotionId = promotions.some(({ id }) => id === chosenId) ? chosenId : null;
  const results = useResults({ days, promotionId });

  return (
    <Stack spacing={3}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
        <TextField
          select
          id="results-promotion"
          label="Ad"
          size="small"
          value={promotionId ?? ALL}
          onChange={(event) => setChosenId(event.target.value === ALL ? null : event.target.value)}
          sx={{ width: 260, maxWidth: '100%' }}
        >
          <MenuItem value={ALL}>All ads</MenuItem>
          {promotions.map(({ id, text }) => (
            <MenuItem key={id} value={id} sx={{ maxWidth: 420 }}>
              <Typography component="span" noWrap>
                {text}
              </Typography>
            </MenuItem>
          ))}
        </TextField>
        <ToggleButtonGroup
          exclusive
          size="small"
          aria-label="Period"
          value={days}
          // null when the chosen one is clicked again
          onChange={(_event, value) => value && setDays(value)}
        >
          {[7, 30].map((value) => (
            <ToggleButton key={value} value={value} sx={{ px: 2, textTransform: 'none' }}>
              {value} days
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </Box>
      <Results query={results} />
      <Box component="section" aria-labelledby="your-ads">
        <Typography id="your-ads" variant="h6" component="h2" sx={{ mb: 1 }}>
          Your ads
        </Typography>
        <Card>
          <PromotionList promotions={promotions} results={results.data?.promotions} days={days} />
        </Card>
      </Box>
    </Stack>
  );
}
