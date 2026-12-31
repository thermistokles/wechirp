import Box from '@mui/material/Box';

import { richTextStyles } from './richTextStyles';

// The editor's box and text styles. Kept apart from Editor.jsx, which loads Tiptap,
// so the placeholder shown while Tiptap loads (in RichTextEditor) can use the same styles.
export function EditorFrame({ children, ...props }) {
  return (
    <Box
      sx={{
        py: 1,
        fontSize: '1.0625rem',
        '& .tiptap': { ...richTextStyles, outline: 'none', minHeight: 28 },
        '& .tiptap p.is-editor-empty:first-of-type::before': {
          content: 'attr(data-placeholder)',
          color: 'text.disabled',
          float: 'left',
          height: 0,
          pointerEvents: 'none',
        },
      }}
      {...props}
    >
      {children}
    </Box>
  );
}
