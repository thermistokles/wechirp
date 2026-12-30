import Card from '@mui/material/Card';
import Typography from '@mui/material/Typography';
import CampaignOutlinedIcon from '@mui/icons-material/CampaignOutlined';

import EmptyState from '../../components/EmptyState';
import { usePageTitle } from '../../hooks/usePageTitle';

// The advertiser's home page. Will show how their ads do: see TODOs/advertiser-portal.md.
export default function Overview() {
  usePageTitle('Overview');
  return (
    <>
      <Typography variant="h4" component="h1" sx={{ fontWeight: 700, mb: 3 }}>
        Overview
      </Typography>
      <Card>
        <EmptyState
          icon={<CampaignOutlinedIcon />}
          title="No ads yet"
          description="You can't create ads yet, but your account is ready. Your ads and their results will show up here."
        />
      </Card>
    </>
  );
}
