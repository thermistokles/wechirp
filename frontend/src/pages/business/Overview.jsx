import { Link as RouterLink } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Skeleton from '@mui/material/Skeleton';
import Typography from '@mui/material/Typography';
import AddIcon from '@mui/icons-material/Add';
import CampaignOutlinedIcon from '@mui/icons-material/CampaignOutlined';

import EmptyState from '../../components/EmptyState';
import ErrorState from '../../components/ErrorState';
import PromotionList from '../../components/PromotionList';
import { usePageTitle } from '../../hooks/usePageTitle';
import { usePromotions } from '../../queries/promotions';

// The advertiser's home page: their ads. Will also show how the ads do: see
// TODOs/advertiser-portal.md.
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
  return (
    <Card>
      {query.isError ? (
        <ErrorState title="Couldn't load your ads" query={query} />
      ) : query.data.length === 0 ? (
        <EmptyState
          icon={<CampaignOutlinedIcon />}
          title="No ads yet"
          description="Write a short text, add a link, and send it in for review."
          action={<CreateButton />}
        />
      ) : (
        <PromotionList promotions={query.data} />
      )}
    </Card>
  );
}
