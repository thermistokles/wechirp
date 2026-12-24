import Box from '@mui/material/Box';
import Skeleton from '@mui/material/Skeleton';

// Grey placeholder shaped like a Post, while posts load
function PostSkeleton() {
  return (
    <Box
      sx={{ display: 'flex', gap: 1.5, px: 2, py: 1.5, borderBottom: 1, borderColor: 'divider' }}
    >
      <Skeleton variant="circular" width={40} height={40} sx={{ flexShrink: 0 }} />
      <Box sx={{ flexGrow: 1 }}>
        <Skeleton width="35%" />
        <Skeleton />
        <Skeleton width="80%" />
        <Box sx={{ display: 'flex', gap: 4, mt: 1 }}>
          <Skeleton width={40} />
          <Skeleton width={40} />
        </Box>
      </Box>
    </Box>
  );
}

export default function PostSkeletons({ count = 3 }) {
  return (
    <Box role="status" aria-label="Loading posts">
      {Array.from({ length: count }, (_, index) => (
        <PostSkeleton key={index} />
      ))}
    </Box>
  );
}
