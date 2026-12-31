import { memo } from 'react';
import FavoriteIcon from '@mui/icons-material/Favorite';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import Box from '@mui/material/Box';

import ActionButton from './ActionButton';
import PromotionCard from './PromotionCard';
import { useSeen } from '../hooks/useSeen';
import { useReportOpened, useReportSeen, useTogglePromotionLike } from '../queries/feedPromotions';

// An ad between the posts. Tells the server when it's seen and when its link is opened.
function FeedPromotion({ promotion }) {
  const {
    id,
    company_name: companyName,
    avatar,
    text,
    link,
    media,
    liked,
    like_count: likeCount,
  } = promotion;
  const toggleLike = useTogglePromotionLike(id);
  const seen = useReportSeen();
  const opened = useReportOpened();
  const ref = useSeen(() => seen.mutate(promotion));

  return (
    <Box ref={ref} sx={{ borderBottom: 1, borderColor: 'divider' }}>
      <PromotionCard
        companyName={companyName}
        avatar={avatar}
        text={text}
        link={link}
        media={media}
        onOpen={() => opened.mutate(promotion)}
        actions={
          <ActionButton
            icon={
              liked ? <FavoriteIcon fontSize="small" /> : <FavoriteBorderIcon fontSize="small" />
            }
            count={likeCount}
            active={liked}
            activeColor="error.main"
            label="Like"
            noun={likeCount === 1 ? 'like' : 'likes'}
            aria-pressed={liked}
            onClick={() => toggleLike.mutate(!liked)}
            sx={{ ml: -1 }}
          />
        }
      />
    </Box>
  );
}

export default memo(FeedPromotion);
