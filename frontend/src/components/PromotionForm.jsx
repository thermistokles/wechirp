import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import AddPhotoAlternateOutlined from '@mui/icons-material/AddPhotoAlternateOutlined';

import FileButton from './FileButton';
import MediaPreviews from './MediaPreviews';
import PromotionCard from './PromotionCard';
import { getErrorMessage, getFieldErrors } from '../api/errors';
import { useAuth } from '../auth/useAuth';
import { useMediaUploads } from '../hooks/useMediaUploads';
import { useCompany } from '../queries/company';
import { PHOTO_TYPES, VIDEO_TYPES } from '../utils/media';
import { toWebUrl } from '../utils/webUrl';

const MAX_LENGTH = 280;
const FIELDS = ['text', 'link', 'media'];

// The form for a new ad, or to change one, with a preview of what people will see.
// promotion: the ad to change. mutation: gets { text, link, media: [{ id }] }.
// onSaved: called when that worked.
export default function PromotionForm({ promotion, mutation, onSaved }) {
  const { user } = useAuth();
  const { data: company } = useCompany();
  const [text, setText] = useState(promotion?.text ?? '');
  const [address, setAddress] = useState(promotion?.link ?? '');
  const [showErrors, setShowErrors] = useState(false);
  const [linkTouched, setLinkTouched] = useState(false);
  const { items, isFull, addFiles, retry, remove, clear } = useMediaUploads(promotion?.media);

  const link = toWebUrl(address);
  const ids = items.map((item) => item.id);
  const uploading = items.some((item) => item.status !== 'done');
  const changed =
    !promotion ||
    text.trim() !== promotion.text ||
    link !== promotion.link ||
    ids.join() !== promotion.media.map((media) => media.id).join();

  const serverErrors = getFieldErrors(mutation.error);
  const generalError =
    mutation.isError && !FIELDS.some((field) => serverErrors[field])
      ? getErrorMessage(mutation.error)
      : null;
  const textError = (showErrors && !text.trim() && 'Write a text for your ad') || serverErrors.text;
  const linkError =
    ((showErrors || (linkTouched && address)) &&
      !link &&
      'Enter the address of a website, like https://example.com') ||
    serverErrors.link;

  // Changing anything hides the server's errors from the last attempt
  const clearServerErrors = () => mutation.isError && mutation.reset();

  const handleSubmit = (event) => {
    event.preventDefault();
    setShowErrors(true);
    if (!text.trim() || !link || uploading) return;
    mutation.mutate(
      { text: text.trim(), link, media: ids.map((id) => ({ id })) },
      {
        onSuccess: () => {
          clear();
          onSaved();
        },
      },
    );
  };

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1.2fr) minmax(0, 1fr)' },
        gap: 3,
        alignItems: 'start',
      }}
    >
      <Card component="form" noValidate onSubmit={handleSubmit} sx={{ p: { xs: 2, sm: 3 } }}>
        <Stack spacing={3}>
          <TextField
            id="promotion-text"
            label="Text"
            required
            fullWidth
            multiline
            minRows={3}
            value={text}
            onChange={(event) => {
              setText(event.target.value);
              clearServerErrors();
            }}
            error={Boolean(textError)}
            helperText={textError || `${text.length} of ${MAX_LENGTH} characters`}
            slotProps={{ htmlInput: { maxLength: MAX_LENGTH } }}
          />
          <TextField
            id="promotion-link"
            label="Link"
            type="url"
            required
            fullWidth
            value={address}
            onChange={(event) => {
              setAddress(event.target.value);
              clearServerErrors();
            }}
            onBlur={() => setLinkTouched(true)}
            error={Boolean(linkError)}
            helperText={linkError || 'Where people go when they click your ad'}
            slotProps={{ htmlInput: { maxLength: 500 } }}
          />
          <Box role="group" aria-labelledby="promotion-media">
            <Typography id="promotion-media" sx={{ fontWeight: 600 }}>
              Photos or video
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
              Up to 4 photos or 1 video. You can also leave this out.
            </Typography>
            <FileButton
              component={Button}
              types={[...PHOTO_TYPES, ...VIDEO_TYPES]}
              multiple
              onSelect={(files) => {
                clearServerErrors();
                addFiles(files);
              }}
              disabled={isFull || mutation.isPending}
              variant="outlined"
              startIcon={<AddPhotoAlternateOutlined />}
            >
              Add photos or a video
            </FileButton>
            {items.length > 0 && (
              <MediaPreviews
                items={items}
                label="Photos and videos in your ad"
                onRemove={(item) => {
                  clearServerErrors();
                  remove(item);
                }}
                onRetry={retry}
                disabled={mutation.isPending}
              />
            )}
            {serverErrors.media && (
              <Typography variant="body2" color="error" role="alert" sx={{ mt: 1 }}>
                {serverErrors.media}
              </Typography>
            )}
          </Box>
          {generalError && <Alert severity="error">{generalError}</Alert>}
          <Box>
            <Button
              type="submit"
              variant="contained"
              size="large"
              disabled={!changed || uploading || mutation.isPending}
            >
              {mutation.isPending ? 'Sending...' : 'Send for review'}
            </Button>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
              {promotion
                ? "A changed ad isn't shown until we've checked it again."
                : 'We check every ad before people see it.'}
            </Typography>
          </Box>
        </Stack>
      </Card>

      <Box component="section" aria-labelledby="promotion-preview">
        <Typography id="promotion-preview" variant="h6" component="h2" sx={{ mb: 1 }}>
          Preview
        </Typography>
        <Card>
          <PromotionCard
            companyName={company?.name ?? user.username}
            avatar={user.avatar}
            text={text || 'Your text'}
            link={link}
            media={items.filter((item) => item.status === 'done').map((item) => item.media)}
          />
        </Card>
      </Box>
    </Box>
  );
}
