import { Outlet } from 'react-router-dom';
import Box from '@mui/material/Box';

import TopNavbar from '../components/TopNavbar';

// Pages for visitors who aren't logged in, such as the landing page
export default function PublicLayout() {
  return (
    <>
      <TopNavbar />
      <Box component="main" sx={{ p: 3 }}>
        <Outlet />
      </Box>
    </>
  );
}
