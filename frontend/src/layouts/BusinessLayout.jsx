import { Outlet } from 'react-router-dom';
import Box from '@mui/material/Box';
import Toolbar from '@mui/material/Toolbar';
import AddCircleIcon from '@mui/icons-material/AddCircle';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutlineOutlined';
import BusinessIcon from '@mui/icons-material/Business';
import BusinessOutlinedIcon from '@mui/icons-material/BusinessOutlined';
import InsertChartIcon from '@mui/icons-material/InsertChart';
import InsertChartOutlinedIcon from '@mui/icons-material/InsertChartOutlined';
import SellIcon from '@mui/icons-material/Sell';
import SellOutlinedIcon from '@mui/icons-material/SellOutlined';

import AppFrame from './AppFrame';
import { useAuth } from '../auth/useAuth';
import Logo from '../components/Logo';
import SideNav from '../components/SideNav';
import { MAIN_CONTENT_ID } from '../components/SkipLink';
import { useCompany } from '../queries/company';

const CONTENT_WIDTH = 1060;

const NAV_ITEMS = [
  {
    label: 'Overview',
    path: '/business',
    icon: <InsertChartOutlinedIcon />,
    activeIcon: <InsertChartIcon />,
  },
  {
    label: 'Create ad',
    path: '/business/new',
    icon: <AddCircleOutlineIcon />,
    activeIcon: <AddCircleIcon />,
  },
  {
    label: 'Prices',
    path: '/business/prices',
    icon: <SellOutlinedIcon />,
    activeIcon: <SellIcon />,
  },
  {
    label: 'Company',
    path: '/business/company',
    icon: <BusinessOutlinedIcon />,
    activeIcon: <BusinessIcon />,
  },
];

// Frame for the advertiser portal: the menu (see AppFrame), and one wide column
export default function BusinessLayout() {
  const { user } = useAuth();
  const { data: company } = useCompany();

  return (
    <AppFrame
      logo={<Logo to="/business" label="Ads" />}
      renderNav={(props) => (
        <SideNav
          logo={<Logo to="/business" label="Ads" compact={props.compact} />}
          items={NAV_ITEMS}
          name={company?.name ?? user.username}
          avatar={user.avatar}
          {...props}
        />
      )}
    >
      <Box
        component="main"
        id={MAIN_CONTENT_ID}
        tabIndex={-1}
        sx={{
          outline: 'none',
          width: '100%',
          maxWidth: CONTENT_WIDTH,
          minWidth: 0,
          px: { xs: 2, md: 3 },
          py: 3,
        }}
      >
        {/* Spacer for the phone top bar */}
        <Toolbar sx={{ display: { sm: 'none' } }} />
        <Outlet />
      </Box>
    </AppFrame>
  );
}
