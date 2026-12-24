import Box from '@mui/material/Box';

// The editor's box and text styles. Kept apart from Editor.jsx, which loads Tiptap,
// so the placeholder shown while Tiptap loads (in Composer) can use the same styles.
export function EditorFrame({ children, ...props }) {
  return (
    <Box
      sx={{
        py: 1,
        fontSize: '1.0625rem',
        '& .tiptap': { outline: 'none', minHeight: 28, overflowWrap: 'anywhere' },
        '& .tiptap p': { my: 0 },
        '& .tiptap > * + *': { mt: 1 },
        '& .tiptap ul, & .tiptap ol': { pl: 3, my: 0 },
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
