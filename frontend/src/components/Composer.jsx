import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';

import Editor from './Editor';

// Editor with a submit button, for new posts and comments.
// onSubmit(content) returns a promise; the editor is cleared when it resolves.
export default function Composer({ placeholder, submitLabel, onSubmit, isSubmitting = false }) {
  const [content, setContent] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!content) return;
    try {
      await onSubmit(content);
      setContent('');
    } catch {
      // Keep the text so the user can try again. The query client reports the error.
    }
  };

  return (
    <Box component="form" onSubmit={handleSubmit}>
      <Editor value={content} onChange={setContent} placeholder={placeholder} />
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 1 }}>
        <Button type="submit" variant="contained" disabled={!content || isSubmitting}>
          {submitLabel}
        </Button>
      </Box>
    </Box>
  );
}
