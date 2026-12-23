import { useMemo } from 'react';
import Typography from '@mui/material/Typography';

import { sanitizeHtml } from '../utils/sanitizeHtml';

// Shows HTML from the editor (posts and comments), sanitized
export default function RichText({ html = '', sx }) {
  const safeHtml = useMemo(() => sanitizeHtml(html), [html]);

  return (
    <Typography
      variant="body2"
      component="div"
      sx={{
        overflowWrap: 'anywhere',
        '& p, & h1, & h2, & h3, & h4, & h5, & h6, & ul, & ol, & blockquote, & pre': { my: 0 },
        // Space between blocks only, so there is no gap above the first or below the last
        '& > * + *': { mt: 1 },
        '& h1, & h2, & h3, & h4, & h5, & h6': { fontSize: '1rem', fontWeight: 700 },
        '& ul, & ol': { pl: 3 },
        '& blockquote': {
          borderLeft: 3,
          borderColor: 'divider',
          color: 'text.secondary',
          ml: 0,
          pl: 1.5,
        },
        '& code': { fontFamily: 'monospace' },
        '& pre': { bgcolor: 'action.hover', borderRadius: 1, p: 1.5, overflowX: 'auto' },
        '& a': { color: 'primary.main' },
        ...sx,
      }}
      dangerouslySetInnerHTML={{ __html: safeHtml }}
    />
  );
}
