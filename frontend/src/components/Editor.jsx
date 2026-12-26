import { useEffect, useState } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';

import { EditorFrame } from './EditorFrame';
import EditorToolbar from './EditorToolbar';

// Clicking a link while editing places the cursor rather than opening the link
const link = { openOnClick: false, defaultProtocol: 'https' };

// With `inlineOnly`: paragraphs with bold, italic, underline, strikethrough and links
const INLINE_ONLY = {
  link,
  blockquote: false,
  bulletList: false,
  code: false,
  codeBlock: false,
  heading: false,
  horizontalRule: false,
  listItem: false,
  listKeymap: false,
  orderedList: false,
  trailingNode: false,
};

// The editor's HTML, or '' if it has no text (e.g. only an empty list). Leaves out blank
// lines at the end: Tiptap adds one after a list, quote or code block to type in.
const getContent = (editor) =>
  editor.getText().trim() ? editor.getHTML().replace(/(<p><\/p>)+$/, '') : '';

// Rich-text input with a formatting toolbar. `value` is HTML, and '' when it has no text.
// onChange(html, text): text is the plain text, e.g. for counting characters.
// label: the name for screen readers. inlineOnly: no lists, quotes or code, for short texts.
// inputProps: more attributes for the editable area, e.g. aria-describedby.
export default function Editor({
  value,
  onChange,
  placeholder = 'Write something...',
  label = placeholder,
  inlineOnly = false,
  inputProps,
}) {
  const [extensions] = useState(() => [
    StarterKit.configure(inlineOnly ? INLINE_ONLY : { link }),
    Placeholder.configure({ placeholder }),
  ]);
  const editor = useEditor({
    extensions,
    content: value,
    // The editable area is a plain div: give it a role and a name for screen readers
    editorProps: {
      attributes: {
        role: 'textbox',
        'aria-multiline': 'true',
        'aria-label': label,
        ...inputProps,
      },
    },
    onUpdate: ({ editor }) => {
      const html = getContent(editor);
      onChange(html, html ? editor.getText() : '');
    },
  });

  // Follow changes made by the parent, such as clearing the value after a submit
  useEffect(() => {
    // useEditor replaces its editor when React hides and shows the component again (e.g.
    // <Suspense>); this then runs with the old one first, and again with the new one
    if (!editor || editor.isDestroyed) return;
    if (value !== getContent(editor)) {
      editor.commands.setContent(value, { emitUpdate: false });
    }
  }, [editor, value]);

  return (
    <>
      <EditorFrame>
        <EditorContent editor={editor} />
      </EditorFrame>
      <EditorToolbar editor={editor} inlineOnly={inlineOnly} />
    </>
  );
}
