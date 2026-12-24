import { useNavigate } from 'react-router-dom';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';

import { usePageTitle } from '../hooks/usePageTitle';

// Title bar at the top of the feed column; stays visible while scrolling (tablet and up).
// subtitle: a line under the title. showBack: a back button to the previous page.
// The title is also used for the browser tab.
export default function PageHeader({ title, subtitle, showBack = false }) {
  const navigate = useNavigate();
  usePageTitle(title);

  return (
    <Box
      sx={{
        position: { xs: 'static', sm: 'sticky' },
        top: 0,
        zIndex: 1,
        display: 'flex',
        alignItems: 'center',
        gap: 2,
        px: 2,
        py: subtitle ? 0.75 : 1.5,
        minHeight: 57,
        bgcolor: 'background.paper',
        borderBottom: 1,
        borderColor: 'divider',
      }}
    >
      {showBack && (
        <IconButton aria-label="Back" edge="start" onClick={() => navigate(-1)}>
          <ArrowBackIcon />
        </IconButton>
      )}
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="h6" component="h1" noWrap sx={{ fontWeight: 700, lineHeight: 1.3 }}>
          {title}
        </Typography>
        {subtitle && (
          <Typography variant="caption" color="text.secondary" component="p">
            {subtitle}
          </Typography>
        )}
      </Box>
    </Box>
  );
}
