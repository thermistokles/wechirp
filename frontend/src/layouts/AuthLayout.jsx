import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';

import Logo from '../components/Logo';
import PageFallback from '../components/PageFallback';
import { useRouteFocus } from '../hooks/useRouteFocus';

// Shared frame for the sign-in, sign-up and password reset forms:
// a card in the middle of the page on larger screens, full width on phones
export default function AuthLayout() {
  useRouteFocus();
  return (
    <Box
      component="main"
      sx={{
        minHeight: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: { xs: 'flex-start', sm: 'center' },
        bgcolor: { xs: 'background.paper', sm: 'background.default' },
        px: 2,
        py: { xs: 4, sm: 6 },
      }}
    >
      <Logo sx={{ color: 'primary.main', mb: 3 }} />
      <Paper
        variant="outlined"
        sx={{
          width: '100%',
          maxWidth: 420,
          p: { xs: 0, sm: 4 },
          borderStyle: { xs: 'none', sm: 'solid' },
          borderRadius: 3,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        <Suspense fallback={<PageFallback />}>
          <Outlet />
        </Suspense>
      </Paper>
    </Box>
  );
}
