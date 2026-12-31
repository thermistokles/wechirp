import { useMemo } from 'react';
import Typography from '@mui/material/Typography';

import { richTextStyles } from './richTextStyles';
import { sanitizeHtml } from '../utils/sanitizeHtml';

// Shows HTML from the editor (posts, comments and bios), sanitized
export default function RichText({ html = '', sx }) {
  const safeHtml = useMemo(() => sanitizeHtml(html), [html]);

  return (
    <Typography
      variant="body2"
      component="div"
      sx={{ ...richTextStyles, ...sx }}
      dangerouslySetInnerHTML={{ __html: safeHtml }}
    />
  );
}
