import Box from '@mui/material/Box';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';

// Grey placeholders shaped like UserListItems, while users load.
// itemSx: the same sx as the real items, so nothing jumps when they arrive.
export default function UserListItemSkeletons({ count = 3, itemSx, spacing = 0 }) {
  return (
    <Stack role="status" aria-label="Loading people" spacing={spacing}>
      {Array.from({ length: count }, (_, index) => (
        <Box key={index} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, ...itemSx }}>
          <Skeleton variant="circular" width={40} height={40} sx={{ flexShrink: 0 }} />
          <Box sx={{ flexGrow: 1 }}>
            <Skeleton width="50%" />
            <Skeleton width="35%" />
          </Box>
          <Skeleton variant="rounded" width={72} height={30} sx={{ borderRadius: 9999 }} />
        </Box>
      ))}
    </Stack>
  );
}
