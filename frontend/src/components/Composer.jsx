import { lazy, Suspense, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';

import CharacterCounter from './CharacterCounter';
import { EditorFrame } from './EditorFrame';
import UserAvatar from './UserAvatar';
import { useAuth } from '../auth/useAuth';

// Tiptap is the largest library in the app, so it's downloaded the first time a
// composer is shown (the feed, or a post's replies), not with the rest of the page
const Editor = lazy(() => import('./Editor'));

// The current user's avatar, an editor, a character counter and a submit button,
// for new posts and comments. onSubmit(content) returns a promise; the editor is
// cleared when it resolves. The limit counts the visible text, not the HTML.
export default function Composer({
  placeholder,
  submitLabel,
  pendingLabel = submitLabel,
  onSubmit,
  isSubmitting = false,
  maxLength = 280,
  avatarSize = 40,
}) {
  const { user } = useAuth();
  const [content, setContent] = useState('');
  const [length, setLength] = useState(0);
  const tooLong = length > maxLength;

  const handleChange = (html, text) => {
    setContent(html);
    setLength(text.length);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!content || tooLong) return;
    try {
      await onSubmit(content);
      setContent('');
      setLength(0);
    } catch {
      // Keep the text so the user can try again. The query client reports the error.
    }
  };

  return (
    <Box component="form" onSubmit={handleSubmit} sx={{ display: 'flex', gap: 1.5 }}>
      <UserAvatar username={user.username} size={avatarSize} />
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <Suspense fallback={<EditorPlaceholder placeholder={placeholder} />}>
          <Editor value={content} onChange={handleChange} placeholder={placeholder} />
        </Suspense>
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: 1.5,
            mt: 1,
          }}
        >
          {length > 0 && <CharacterCounter length={length} maxLength={maxLength} />}
          <Button
            type="submit"
            variant="contained"
            size={avatarSize < 40 ? 'small' : 'medium'}
            disabled={!content || tooLong || isSubmitting}
          >
            {isSubmitting ? pendingLabel : submitLabel}
          </Button>
        </Box>
      </Box>
    </Box>
  );
}

// Looks like the empty editor while its code loads, so nothing moves when it appears
function EditorPlaceholder({ placeholder }) {
  return (
    <EditorFrame aria-hidden>
      <Box sx={{ minHeight: 28, color: 'text.disabled' }}>{placeholder}</Box>
    </EditorFrame>
  );
}
