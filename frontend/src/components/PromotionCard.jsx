import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Typography from '@mui/material/Typography';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';

import PostMedia from './PostMedia';
import UserAvatar from './UserAvatar';
import { getDomain } from '../utils/webUrl';

// An ad as people see it, in the feed (see FeedPromotion) and in the advertiser's preview.
// link: null while its address isn't complete. actions: buttons next to the link.
// onOpen: called when someone opens the link.
export default function PromotionCard({ companyName, avatar, text, link, media, actions, onOpen }) {
  return (
    <Box
      component="article"
      aria-label={`Ad by ${companyName}`}
      sx={{ display: 'flex', gap: 1.5, px: 2, py: 1.5 }}
    >
      <UserAvatar username={companyName} src={avatar} />
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Typography variant="subtitle2" component="span" noWrap sx={{ fontWeight: 700 }}>
            {companyName}
          </Typography>
          <Chip label="Ad" size="small" variant="outlined" sx={{ borderRadius: 1, height: 20 }} />
        </Box>
        <Typography sx={{ mt: 0.5, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
          {text}
        </Typography>
        {media.length > 0 && <PostMedia media={media} />}
        {(actions || link) && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1 }}>
            {actions}
            {link && (
              <Button
                component="a"
                href={link}
                target="_blank"
                rel="noopener noreferrer sponsored"
                onClick={onOpen}
                // The middle mouse button opens it in a new tab
                onAuxClick={(event) => event.button === 1 && onOpen?.()}
                variant="contained"
                size="small"
                endIcon={<OpenInNewIcon />}
                sx={{ ml: 'auto', minWidth: 0, overflowWrap: 'anywhere' }}
              >
                Visit {getDomain(link)}
              </Button>
            )}
          </Box>
        )}
      </Box>
    </Box>
  );
}
