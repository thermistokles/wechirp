// How rich text looks, shared by the editor and RichText, so text looks the same while
// it's written as after it's posted
export const richTextStyles = {
  overflowWrap: 'anywhere',
  '& p, & h1, & h2, & h3, & h4, & h5, & h6, & ul, & ol, & blockquote, & pre': { my: 0 },
  // Space between blocks only, so there is no gap above the first or below the last
  '& > * + *, & blockquote > * + *': { mt: 1 },
  // Blank lines: browsers give empty paragraphs no height
  '& p:empty:not(:last-child)::before': { content: '"\\00a0"' },
  '& h1, & h2, & h3, & h4, & h5, & h6': { fontSize: '1rem', fontWeight: 700 },
  '& ul, & ol': { pl: 3 },
  '& blockquote': {
    borderLeft: 3,
    borderColor: 'divider',
    color: 'text.secondary',
    mx: 0,
    pl: 1.5,
  },
  '& code': { fontFamily: 'monospace' },
  '& pre': { bgcolor: 'action.hover', borderRadius: 1, p: 1.5, overflowX: 'auto' },
  '& a': { color: 'primary.main' },
};
