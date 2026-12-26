import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';

import FileButton from './FileButton';
import UserAvatar from './UserAvatar';
import { notify } from '../notifications/notify';
import { useDeleteAvatar, useUploadAvatar } from '../queries/account';
import { getPhotoProblem, MAX_PHOTO_MB, PHOTO_TYPES } from '../utils/media';

// Shows, changes and removes the profile picture. Saved at once, apart from the profile form.
export default function AvatarField({ account }) {
  const upload = useUploadAvatar();
  const remove = useDeleteAvatar();
  const isPending = upload.isPending || remove.isPending;

  const handleSelect = ([file]) => {
    const problem = getPhotoProblem(file);
    if (problem) {
      notify(problem);
      return;
    }
    upload.mutate(file, {
      onSuccess: () => notify('Your profile picture has been saved.', 'success'),
    });
  };

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
      <UserAvatar username={account.username} src={account.avatar} size={88} />
      <div>
        <FileButton
          component={Button}
          types={PHOTO_TYPES}
          variant="outlined"
          size="small"
          disabled={isPending}
          onSelect={handleSelect}
        >
          {upload.isPending ? 'Uploading...' : account.avatar ? 'Change picture' : 'Add a picture'}
        </FileButton>
        {account.avatar && (
          <Button
            size="small"
            color="error"
            disabled={isPending}
            onClick={() => remove.mutate()}
            sx={{ ml: 1 }}
          >
            {remove.isPending ? 'Removing...' : 'Remove'}
          </Button>
        )}
        <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 0.5 }}>
          JPEG, PNG or WebP, up to {MAX_PHOTO_MB} MB. It&apos;s cropped to a square.
        </Typography>
      </div>
    </Box>
  );
}
