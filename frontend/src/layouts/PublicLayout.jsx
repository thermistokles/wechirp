import { Outlet } from 'react-router-dom';
import Box from '@mui/material/Box';

import TopNavbar from '../components/TopNavbar';
import { useRouteFocus } from '../hooks/useRouteFocus';

// Pages for visitors who aren't logged in, such as the landing page
export default function PublicLayout() {
  useRouteFocus();
  return (
    <Box sx={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column' }}>
      <TopNavbar />
      <Box component="main" sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
        <Outlet />
      </Box>
    </Box>
  );
}
