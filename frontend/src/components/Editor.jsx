import { useEffect } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import Box from '@mui/material/Box';

// Rich-text input. `value` is HTML, and '' when the editor is empty.
// onChange(html, text): text is the plain text, e.g. for counting characters.
export default function Editor({ value, onChange, placeholder = 'Write something...' }) {
  const editor = useEditor({
    extensions: [StarterKit, Placeholder.configure({ placeholder })],
    content: value,
    // The editable area is a plain div: give it a role and a name for screen readers
    editorProps: {
      attributes: { role: 'textbox', 'aria-multiline': 'true', 'aria-label': placeholder },
    },
    onUpdate: ({ editor }) => {
      if (editor.isEmpty) {
        onChange('', '');
      } else {
        onChange(editor.getHTML(), editor.getText());
      }
    },
  });

  // Follow changes made by the parent, such as clearing the value after a submit
  useEffect(() => {
    if (!editor) return;
    const current = editor.isEmpty ? '' : editor.getHTML();
    if (value !== current) {
      editor.commands.setContent(value);
    }
  }, [editor, value]);

  return (
    <Box
      sx={{
        py: 1,
        fontSize: '1.0625rem',
        '& .tiptap': { outline: 'none', minHeight: 28, overflowWrap: 'anywhere' },
        '& .tiptap p': { my: 0 },
        '& .tiptap > * + *': { mt: 1 },
        '& .tiptap ul, & .tiptap ol': { pl: 3, my: 0 },
        '& .tiptap p.is-editor-empty:first-of-type::before': {
          content: 'attr(data-placeholder)',
          color: 'text.disabled',
          float: 'left',
          height: 0,
          pointerEvents: 'none',
        },
      }}
    >
      <EditorContent editor={editor} />
    </Box>
  );
}
