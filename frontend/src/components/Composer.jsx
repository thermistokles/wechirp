import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import AddPhotoAlternateOutlined from '@mui/icons-material/AddPhotoAlternateOutlined';

import CharacterCounter from './CharacterCounter';
import PhotoButton from './PhotoButton';
import PhotoPreviews from './PhotoPreviews';
import RichTextEditor from './RichTextEditor';
import UserAvatar from './UserAvatar';
import { useAuth } from '../auth/useAuth';
import { usePhotoUploads } from '../hooks/usePhotoUploads';
import { MAX_PHOTOS } from '../utils/photos';

// The current user's avatar, an editor, a character counter and a submit button,
// for new posts and comments. onSubmit(content) returns a promise; the editor is
// cleared when it resolves. The limit counts the visible text, not the HTML.
// allowPhotos: photos can be added with a button, by pasting or by dropping them, and
// onSubmit gets them as a second argument: [{ id, alt_text }].
export default function Composer({
  placeholder,
  submitLabel,
  pendingLabel = submitLabel,
  onSubmit,
  isSubmitting = false,
  maxLength = 280,
  avatarSize = 40,
  allowPhotos = false,
}) {
  const { user } = useAuth();
  const [content, setContent] = useState('');
  const [length, setLength] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const { photos, addFiles, retry, remove, setAltText, clear } = usePhotoUploads();

  const canSubmit =
    (content || photos.length > 0) &&
    length <= maxLength &&
    photos.every((photo) => photo.status === 'done') &&
    !isSubmitting;

  const handleChange = (html, text) => {
    setContent(html);
    setLength(text.length);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!canSubmit) return;
    try {
      if (allowPhotos) {
        await onSubmit(
          content,
          photos.map(({ id, altText }) => ({ id, alt_text: altText.trim() })),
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
  const photoHandlers = allowPhotos && {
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
      {...photoHandlers}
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
        {photos.length > 0 && (
          <PhotoPreviews
            photos={photos}
            onRemove={remove}
            onRetry={retry}
            onAltTextChange={setAltText}
            disabled={isSubmitting}
          />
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
          {allowPhotos && (
            <PhotoButton
              component={IconButton}
              multiple
              onSelect={addFiles}
              disabled={photos.length >= MAX_PHOTOS || isSubmitting}
              aria-label="Add photos"
              title="Add photos"
              color="primary"
              size="small"
              sx={{ mr: 'auto', ml: -0.5 }}
            >
              <AddPhotoAlternateOutlined />
            </PhotoButton>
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
