import { lazy, Suspense } from 'react';
import Box from '@mui/material/Box';

import { EditorFrame } from './EditorFrame';

// Tiptap is the largest library in the app, so it's downloaded the first time an
// editor is shown (the feed, a post's replies or the settings), not with the rest of the page
const Editor = lazy(() => import('./Editor'));

// The rich-text editor, with a stand-in while its code loads. Takes the props of Editor.
export default function RichTextEditor(props) {
  return (
    <Suspense fallback={<EditorPlaceholder placeholder={props.placeholder} />}>
      <Editor {...props} />
    </Suspense>
  );
}

// Looks like the empty editor and leaves room for its toolbar, so nothing moves when it appears
function EditorPlaceholder({ placeholder }) {
  return (
    <Box aria-hidden>
      <EditorFrame>
        <Box sx={{ minHeight: 28, color: 'text.disabled' }}>{placeholder}</Box>
      </EditorFrame>
      <Box sx={{ height: 32 }} />
    </Box>
  );
}
