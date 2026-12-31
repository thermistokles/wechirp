import { useState } from 'react';
import Button from '@mui/material/Button';
import Popover from '@mui/material/Popover';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';

import { toLinkUrl } from '../utils/toLinkUrl';

// Asks for an address, then links the selected text to it, changes the link at the
// cursor, or, with nothing selected, inserts the address as a link
export default function LinkPopover({ editor, anchorEl, onClose }) {
  const [currentUrl] = useState(() => editor.getAttributes('link').href ?? '');
  const [address, setAddress] = useState(currentUrl);
  const [invalid, setInvalid] = useState(false);

  const close = () => {
    onClose();
    editor.commands.focus();
  };

  const removeLink = () => {
    editor.chain().extendMarkRange('link').unsetLink().run();
    close();
  };

  const applyLink = () => {
    const href = toLinkUrl(address);
    if (!href) {
      setInvalid(true);
      return;
    }
    if (editor.state.selection.empty && !currentUrl) {
      editor
        .chain()
        .insertContent({
          type: 'text',
          text: address.trim(),
          marks: [{ type: 'link', attrs: { href } }],
        })
        // Text typed after it isn't part of the link
        .unsetMark('link')
        .run();
    } else {
      editor.chain().extendMarkRange('link').setLink({ href }).run();
    }
    close();
  };

  return (
    <Popover
      open
      anchorEl={anchorEl}
      onClose={close}
      // The focus goes back to the text instead of the button
      disableRestoreFocus
      anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
      slotProps={{ paper: { role: 'dialog', 'aria-label': 'Link', sx: { p: 1.5, width: 320 } } }}
    >
      {/* Not a <form>: its submit event would also reach the form around the editor */}
      <TextField
        label="Link address"
        placeholder="example.com"
        type="url"
        size="small"
        fullWidth
        autoFocus
        value={address}
        onChange={(event) => {
          setAddress(event.target.value);
          setInvalid(false);
        }}
        onKeyDown={(event) => {
          if (event.key !== 'Enter') return;
          event.preventDefault();
          applyLink();
        }}
        error={invalid}
        helperText={invalid && 'Enter a valid address, like example.com'}
      />
      <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end', mt: 1 }}>
        {currentUrl && (
          <Button size="small" color="error" onClick={removeLink}>
            Remove
          </Button>
        )}
        <Button size="small" variant="contained" onClick={applyLink}>
          Apply
        </Button>
      </Stack>
    </Popover>
  );
}
