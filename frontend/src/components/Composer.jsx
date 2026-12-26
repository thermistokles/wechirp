import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import AddPhotoAlternateOutlined from '@mui/icons-material/AddPhotoAlternateOutlined';

import CharacterCounter from './CharacterCounter';
import FileButton from './FileButton';
import MediaPreviews from './MediaPreviews';
import RichTextEditor from './RichTextEditor';
import UserAvatar from './UserAvatar';
import { useAuth } from '../auth/useAuth';
import { useMediaUploads } from '../hooks/useMediaUploads';
import { PHOTO_TYPES, VIDEO_TYPES } from '../utils/media';

// The current user's avatar, an editor, a character counter and a submit button,
// for new posts and comments. onSubmit(content) returns a promise; the editor is
// cleared when it resolves. The limit counts the visible text, not the HTML.
// allowMedia: photos or a video can be added with a button, by pasting or by dropping them, and
// onSubmit gets them as a second argument: [{ id }].
export default function Composer({
  placeholder,
  submitLabel,
  pendingLabel = submitLabel,
  onSubmit,
  isSubmitting = false,
  maxLength = 280,
  avatarSize = 40,
  allowMedia = false,
}) {
  const { user } = useAuth();
  const [content, setContent] = useState('');
  const [length, setLength] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const { items, isFull, addFiles, retry, remove, clear } = useMediaUploads();

  const canSubmit =
    (content || items.length > 0) &&
    length <= maxLength &&
    items.every((item) => item.status === 'done') &&
    !isSubmitting;

  const handleChange = (html, text) => {
    setContent(html);
    setLength(text.length);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!canSubmit) return;
    try {
      if (allowMedia) {
        await onSubmit(
          content,
          items.map(({ id }) => ({ id })),
        );
        clear();
      } else {
        await onSubmit(content);
      }
      setContent('');
      setLength(0);
    } catch {
      // Keep the text so the user can try again. The query client reports the error.
    }
  };

  // These run before the editor's own handlers, which skip events that are already handled
  const mediaHandlers = allowMedia && {
    onPasteCapture: (event) => {
      const { files } = event.clipboardData;
      // Text copied from e.g. a word processor comes with a picture of it: paste the text
      if (!files.length || event.clipboardData.getData('text/plain')) return;
      event.preventDefault();
      if (!isSubmitting) addFiles([...files]);
    },
    onDragOver: (event) => {
      if (!event.dataTransfer.types.includes('Files')) return;
      event.preventDefault();
      setIsDragging(true);
    },
    onDragLeave: (event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setIsDragging(false);
    },
    onDropCapture: (event) => {
      setIsDragging(false);
      const { files } = event.dataTransfer;
      if (!files.length) return;
      event.preventDefault();
      if (!isSubmitting) addFiles([...files]);
    },
  };

  return (
    <Box
      component="form"
      onSubmit={handleSubmit}
      {...mediaHandlers}
      sx={{
        display: 'flex',
        gap: 1.5,
        borderRadius: 1,
        outline: isDragging ? '2px dashed' : 'none',
        outlineColor: 'primary.main',
        outlineOffset: 4,
      }}
    >
      <UserAvatar username={user.username} src={user.avatar} size={avatarSize} />
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <RichTextEditor value={content} onChange={handleChange} placeholder={placeholder} />
        {items.length > 0 && (
          <MediaPreviews items={items} onRemove={remove} onRetry={retry} disabled={isSubmitting} />
        )}
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: 1.5,
            mt: 1,
          }}
        >
          {allowMedia && (
            <FileButton
              component={IconButton}
              types={[...PHOTO_TYPES, ...VIDEO_TYPES]}
              multiple
              onSelect={addFiles}
              disabled={isFull || isSubmitting}
              aria-label="Add photos or a video"
              title="Add photos or a video"
              color="primary"
              size="small"
              sx={{ mr: 'auto', ml: -0.5 }}
            >
              <AddPhotoAlternateOutlined />
            </FileButton>
          )}
          {length > 0 && <CharacterCounter length={length} maxLength={maxLength} />}
          <Button
            type="submit"
            variant="contained"
            size={avatarSize < 40 ? 'small' : 'medium'}
            disabled={!canSubmit}
          >
            {isSubmitting ? pendingLabel : submitLabel}
          </Button>
        </Box>
      </Box>
    </Box>
  );
}
