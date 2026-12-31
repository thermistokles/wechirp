import { useState } from 'react';
import { useEditorState } from '@tiptap/react';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import CodeIcon from '@mui/icons-material/Code';
import DataObjectIcon from '@mui/icons-material/DataObject';
import FormatBoldIcon from '@mui/icons-material/FormatBold';
import FormatItalicIcon from '@mui/icons-material/FormatItalic';
import FormatListBulletedIcon from '@mui/icons-material/FormatListBulleted';
import FormatListNumberedIcon from '@mui/icons-material/FormatListNumbered';
import FormatQuoteIcon from '@mui/icons-material/FormatQuote';
import FormatUnderlinedIcon from '@mui/icons-material/FormatUnderlined';
import InsertLinkIcon from '@mui/icons-material/InsertLink';
import StrikethroughSIcon from '@mui/icons-material/StrikethroughS';

import LinkPopover from './LinkPopover';

// name: the Tiptap mark or node. run(chain): what a click does.
const INLINE_TOOLS = [
  { name: 'bold', label: 'Bold', Icon: FormatBoldIcon, run: (chain) => chain.toggleBold() },
  { name: 'italic', label: 'Italic', Icon: FormatItalicIcon, run: (chain) => chain.toggleItalic() },
  {
    name: 'underline',
    label: 'Underline',
    Icon: FormatUnderlinedIcon,
    run: (chain) => chain.toggleUnderline(),
  },
  {
    name: 'strike',
    label: 'Strikethrough',
    Icon: StrikethroughSIcon,
    run: (chain) => chain.toggleStrike(),
  },
];
const LINK_TOOL = { name: 'link', label: 'Link', Icon: InsertLinkIcon };
const BLOCK_TOOLS = [
  { name: 'code', label: 'Code', Icon: CodeIcon, run: (chain) => chain.toggleCode() },
  {
    name: 'bulletList',
    label: 'Bulleted list',
    Icon: FormatListBulletedIcon,
    run: (chain) => chain.toggleBulletList(),
  },
  {
    name: 'orderedList',
    label: 'Numbered list',
    Icon: FormatListNumberedIcon,
    run: (chain) => chain.toggleOrderedList(),
  },
  {
    name: 'blockquote',
    label: 'Quote',
    Icon: FormatQuoteIcon,
    run: (chain) => chain.toggleBlockquote(),
  },
  {
    name: 'codeBlock',
    label: 'Code block',
    Icon: DataObjectIcon,
    run: (chain) => chain.toggleCodeBlock(),
  },
];

const INLINE_ONLY_TOOLS = [...INLINE_TOOLS, LINK_TOOL];
const ALL_TOOLS = [...INLINE_ONLY_TOOLS, ...BLOCK_TOOLS];

// Formatting buttons for the editor. Like other toolbars it's a single Tab stop: the arrow
// keys move between the buttons, so Tab goes straight on to the submit button.
export default function EditorToolbar({ editor, inlineOnly }) {
  const tools = inlineOnly ? INLINE_ONLY_TOOLS : ALL_TOOLS;
  const [tabStop, setTabStop] = useState(0);
  const [linkAnchor, setLinkAnchor] = useState(null);
  // Re-renders the toolbar only when a button's state changes, not on every key press
  const active = useEditorState({
    editor,
    selector: ({ editor }) =>
      Object.fromEntries(tools.map(({ name }) => [name, editor.isActive(name)])),
  });

  const handleKeyDown = (event) => {
    const last = tools.length - 1;
    const next = {
      ArrowRight: tabStop === last ? 0 : tabStop + 1,
      ArrowLeft: tabStop === 0 ? last : tabStop - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    event.currentTarget.querySelectorAll('button')[next].focus();
  };

  return (
    <>
      <Box
        role="toolbar"
        aria-label="Formatting"
        onKeyDown={handleKeyDown}
        sx={{ display: 'flex', flexWrap: 'wrap', ml: -0.75 }}
      >
        {tools.map(({ name, label, Icon, run }, index) => (
          <Tooltip key={name} title={label}>
            <IconButton
              aria-label={label}
              aria-pressed={active[name]}
              tabIndex={index === tabStop ? 0 : -1}
              onFocus={() => setTabStop(index)}
              // Keeps the focus, and on phones the keyboard, in the text
              onMouseDown={(event) => event.preventDefault()}
              onClick={(event) => {
                if (run) run(editor.chain().focus()).run();
                else setLinkAnchor(event.currentTarget);
              }}
              sx={{
                width: 32,
                height: 32,
                p: 0,
                borderRadius: 1,
                color: active[name] ? 'primary.main' : 'text.secondary',
                bgcolor: active[name] ? 'action.selected' : undefined,
              }}
            >
              <Icon fontSize="small" />
            </IconButton>
          </Tooltip>
        ))}
      </Box>
      {/* Outside the toolbar, so its arrow keys don't reach handleKeyDown */}
      {linkAnchor && (
        <LinkPopover editor={editor} anchorEl={linkAnchor} onClose={() => setLinkAnchor(null)} />
      )}
    </>
  );
}
