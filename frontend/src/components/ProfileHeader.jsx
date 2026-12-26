import Box from '@mui/material/Box';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import CalendarMonthOutlined from '@mui/icons-material/CalendarMonthOutlined';

import RichText from './RichText';
import UserAvatar from './UserAvatar';
import { bioToHtml } from '../utils/bio';
import { formatMonthYear } from '../utils/formatDate';

const AVATAR_SIZE = 88;

// Top of a profile page: avatar, name, bio, join date and follow counts.
// action: e.g. a FollowButton, shown at the top right.
export default function ProfileHeader({ profile, action }) {
  return (
    <Box
      component="section"
      aria-label="Profile"
      sx={{ px: 2, py: 2.5, borderBottom: 1, borderColor: 'divider' }}
    >
      <Box
        sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 2 }}
      >
        <UserAvatar username={profile.username} src={profile.avatar} size={AVATAR_SIZE} />
        {action}
      </Box>

      <Typography
        variant="h5"
        component="h2"
        sx={{ fontWeight: 800, mt: 1.5, wordBreak: 'break-word' }}
      >
        {profile.username}
      </Typography>

      {profile.bio && (
        <RichText html={bioToHtml(profile.bio)} sx={{ mt: 1, typography: 'body1' }} />
      )}

      <Typography
        variant="body2"
        color="text.secondary"
        sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 1 }}
      >
        <CalendarMonthOutlined fontSize="small" aria-hidden />
        Joined {formatMonthYear(profile.created_at)}
      </Typography>

      <Stack direction="row" spacing={2.5} sx={{ mt: 1.5 }}>
        <Count value={profile.following_count} label="Following" />
        <Count
          value={profile.followers_count}
          label={profile.followers_count === 1 ? 'Follower' : 'Followers'}
        />
      </Stack>
    </Box>
  );
}

function Count({ value, label }) {
  return (
    <Typography variant="body2" color="text.secondary">
      <Box component="span" sx={{ fontWeight: 700, color: 'text.primary' }}>
        {value}
      </Box>{' '}
      {label}
    </Typography>
  );
}

export function ProfileHeaderSkeleton() {
  return (
    <Box
      role="status"
      aria-label="Loading profile"
      sx={{ px: 2, py: 2.5, borderBottom: 1, borderColor: 'divider' }}
    >
      <Skeleton variant="circular" width={AVATAR_SIZE} height={AVATAR_SIZE} />
      <Skeleton width="40%" height={36} sx={{ mt: 1.5 }} />
      <Skeleton width="70%" />
      <Skeleton width="30%" />
      <Skeleton width="45%" sx={{ mt: 1 }} />
    </Box>
  );
}
