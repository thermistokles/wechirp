import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Skeleton from '@mui/material/Skeleton';
import Typography from '@mui/material/Typography';

import EmptyState from '../../components/EmptyState';
import ErrorState from '../../components/ErrorState';
import PromotionForm from '../../components/PromotionForm';
import { usePageTitle } from '../../hooks/usePageTitle';
import { notify } from '../../notifications/notify';
import { usePromotions, useUpdatePromotion } from '../../queries/promotions';

export default function EditPromotion() {
  usePageTitle('Edit ad');
  const id = Number(useParams().promotionId);

  return (
    <>
      <Typography variant="h4" component="h1" sx={{ fontWeight: 700, mb: 3 }}>
        Edit ad
      </Typography>
      <EditForm key={id} id={id} />
    </>
  );
}

// The form appears once the ad has loaded, so it starts with its values
function EditForm({ id }) {
  const navigate = useNavigate();
  const query = usePromotions();
  const updatePromotion = useUpdatePromotion(id);

  if (query.isPending) {
    return <Skeleton variant="rounded" height={320} role="status" aria-label="Loading your ad" />;
  }
  if (query.isError) return <ErrorState title="Couldn't load your ad" query={query} />;

  const promotion = query.data.find((ad) => ad.id === id);
  if (!promotion) {
    return (
      <Card>
        <EmptyState
          title="This ad doesn't exist"
          description="It may have been deleted."
          action={
            <Button component={RouterLink} to="/business" variant="outlined">
              Show my ads
            </Button>
          }
        />
      </Card>
    );
  }
  return (
    <PromotionForm
      promotion={promotion}
      mutation={updatePromotion}
      onSaved={(saved) => {
        notify(
          saved.status === 'in_review'
            ? 'Your changes have been sent for review.'
            : 'Your budget has been saved.',
          'success',
        );
        navigate('/business');
      }}
    />
  );
}
