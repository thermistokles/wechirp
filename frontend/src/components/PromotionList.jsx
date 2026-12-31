import { useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import Typography from '@mui/material/Typography';

import { useDeletePromotion, useSetPromotionRunning } from '../queries/promotions';
import { formatDateTime, formatTimeAgo } from '../utils/formatDate';
import { formatDollars } from '../utils/money';
import { formatNumber, formatRate } from '../utils/results';
import { getDomain } from '../utils/webUrl';

const STATUSES = {
  in_review: { label: 'In review', color: 'warning' },
  running: { label: 'Running', color: 'success' },
  paused: { label: 'Paused', color: 'default' },
  rejected: { label: 'Rejected', color: 'error' },
  ended: { label: 'Ended', color: 'default' },
};

const plural = (number, noun) => `${formatNumber(number)} ${noun}${number === 1 ? '' : 's'}`;

const NO_RESULTS = { views: 0, clicks: 0, likes: 0 };

// The advertiser's ads, with buttons to change, pause and delete them.
// results: the totals of each ad that has any, [{ id, views, clicks, likes }]; undefined until
// they're loaded. days: their period.
export default function PromotionList({ promotions, results, days }) {
  const [deleting, setDeleting] = useState(null);

  return (
    <>
      <Box component="ul" aria-label="Your ads" sx={{ listStyle: 'none', m: 0, p: 0 }}>
        {promotions.map((promotion) => (
          <PromotionItem
            key={promotion.id}
            promotion={promotion}
            results={results && (results.find(({ id }) => id === promotion.id) ?? NO_RESULTS)}
            days={days}
            onDelete={() => setDeleting(promotion)}
          />
        ))}
      </Box>
      {deleting && <DeleteDialog promotion={deleting} onClose={() => setDeleting(null)} />}
    </>
  );
}

function PromotionItem({ promotion, results, days, onDelete }) {
  const setRunning = useSetPromotionRunning();
  const { id, text, link, media, status, review_note: reviewNote, created_at: date } = promotion;
  const picture = media[0]?.poster ?? media[0]?.url;
  const textId = `promotion-${id}`;
  // So screen readers say which ad a button is for
  const describe = { 'aria-describedby': textId };

  return (
    <Box
      component="li"
      sx={{
        display: 'flex',
        gap: 2,
        p: 2,
        borderBottom: 1,
        borderColor: 'divider',
        '&:last-child': { borderBottom: 0 },
      }}
    >
      {picture && (
        <Box
          component="img"
          src={picture}
          alt=""
          sx={{
            width: { xs: 64, sm: 96 },
            height: { xs: 64, sm: 72 },
            objectFit: 'cover',
            borderRadius: 1,
            flexShrink: 0,
          }}
        />
      )}
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <Typography
          id={textId}
          sx={{
            fontWeight: 600,
            overflowWrap: 'anywhere',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {text}
        </Typography>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1, mt: 0.75 }}>
          <Chip size="small" variant="outlined" {...STATUSES[status]} />
          <Typography variant="body2" color="text.secondary">
            {getDomain(link)} ·{' '}
            <time dateTime={date} title={formatDateTime(date)}>
              {formatTimeAgo(date)}
            </time>
          </Typography>
        </Box>
        {results && (
          <Typography variant="body2" sx={{ mt: 1 }}>
            {plural(results.views, 'view')} · {plural(results.clicks, 'click')} (
            {formatRate(results.clicks, results.views)}) · {plural(results.likes, 'like')} in {days}{' '}
            days
          </Typography>
        )}
        <Typography variant="body2" sx={{ mt: 0.5 }}>
          {formatDollars(promotion.spent)} of {formatDollars(promotion.budget)} spent
        </Typography>
        {status === 'ended' && (
          <Typography variant="body2" sx={{ mt: 1 }}>
            The budget is used up. Choose a higher one to show the ad again.
          </Typography>
        )}
        {status === 'rejected' && (
          <Typography variant="body2" sx={{ mt: 1 }}>
            {reviewNote} Change the ad to send it in again.
          </Typography>
        )}
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 1, ml: -0.75 }}>
          <Button size="small" component={RouterLink} to={`/business/edit/${id}`} {...describe}>
            Edit
          </Button>
          {(status === 'running' || status === 'paused') && (
            <Button
              size="small"
              disabled={setRunning.isPending}
              onClick={() =>
                setRunning.mutate({ id, action: status === 'running' ? 'pause' : 'resume' })
              }
              {...describe}
            >
              {status === 'running' ? 'Pause' : 'Resume'}
            </Button>
          )}
          <Button size="small" color="error" onClick={onDelete} {...describe}>
            Delete
          </Button>
        </Box>
      </Box>
    </Box>
  );
}

function DeleteDialog({ promotion, onClose }) {
  const deletePromotion = useDeletePromotion();

  return (
    <Dialog open onClose={onClose} aria-labelledby="delete-title" aria-describedby="delete-text">
      <DialogTitle id="delete-title">Delete this ad?</DialogTitle>
      <DialogContent>
        <DialogContentText id="delete-text">
          People won&apos;t see it any more, and you can&apos;t get it back.
        </DialogContentText>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          color="error"
          disabled={deletePromotion.isPending}
          onClick={() => deletePromotion.mutate(promotion.id, { onSettled: onClose })}
        >
          Delete
        </Button>
      </DialogActions>
    </Dialog>
  );
}
