import { useRef } from 'react';

import { PHOTO_TYPES } from '../utils/photos';

// A button that opens the file picker. `component` is the button to show, e.g. MUI's
// Button; the other props go to it. onSelect(files): called with the chosen files.
export default function PhotoButton({
  component: Component,
  multiple = false,
  onSelect,
  ...props
}) {
  const input = useRef(null);

  return (
    <>
      <input
        ref={input}
        type="file"
        accept={PHOTO_TYPES.join(',')}
        multiple={multiple}
        hidden
        data-testid="photo-input"
        onChange={(event) => {
          const files = [...event.target.files];
          // So choosing the same file again counts as a change
          event.target.value = '';
          if (files.length) onSelect(files);
        }}
      />
      <Component {...props} onClick={() => input.current.click()} />
    </>
  );
}
