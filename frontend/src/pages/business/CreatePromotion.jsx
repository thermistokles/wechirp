import { useNavigate } from 'react-router-dom';
import Typography from '@mui/material/Typography';

import PromotionForm from '../../components/PromotionForm';
import { usePageTitle } from '../../hooks/usePageTitle';
import { notify } from '../../notifications/notify';
import { useCreatePromotion } from '../../queries/promotions';

export default function CreatePromotion() {
  usePageTitle('Create ad');
  const navigate = useNavigate();
  const createPromotion = useCreatePromotion();

  return (
    <>
      <Typography variant="h4" component="h1" sx={{ fontWeight: 700, mb: 3 }}>
        Create ad
      </Typography>
      <PromotionForm
        mutation={createPromotion}
        onSaved={() => {
          notify('Your ad has been sent for review.', 'success');
          navigate('/business');
        }}
      />
    </>
  );
}
