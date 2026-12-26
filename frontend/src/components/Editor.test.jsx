import { act, screen, waitFor, within } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import RichTextEditor from './RichTextEditor';
import { renderWithProviders } from '../test/render';

// Renders the editor in a form, as in the app. `onChange` gets the latest HTML.
async function renderEditor({ initial = '', ...props } = {}) {
  const onChange = vi.fn();
  const onSubmit = vi.fn((event) => event.preventDefault());
  function Form() {
    const [value, setValue] = useState(initial);
    return (
      <form onSubmit={onSubmit}>
        <RichTextEditor
          value={value}
          onChange={(html) => {
            onChange(html);
            setValue(html);
          }}
          label="Text"
          {...props}
        />
      </form>
    );
  }
  const { user } = renderWithProviders(<Form />);
  const { editor } = await screen.findByRole('textbox', { name: 'Text' });
  return { user, editor, onChange, onSubmit };
}

const button = (name) => screen.getByRole('button', { name });
const run = (callback) => act(async () => callback());

describe('Editor toolbar', () => {
  it.each([
    ['Bold', '<p><strong>Hi</strong></p>'],
    ['Italic', '<p><em>Hi</em></p>'],
    ['Underline', '<p><u>Hi</u></p>'],
    ['Strikethrough', '<p><s>Hi</s></p>'],
    ['Code', '<p><code>Hi</code></p>'],
    ['Bulleted list', '<ul><li><p>Hi</p></li></ul>'],
    ['Numbered list', '<ol><li><p>Hi</p></li></ol>'],
    ['Quote', '<blockquote><p>Hi</p></blockquote>'],
    ['Code block', '<pre><code>Hi</code></pre>'],
  ])('%s formats the selected text, and shows it is on', async (name, html) => {
    const { user, editor, onChange, onSubmit } = await renderEditor({ initial: '<p>Hi</p>' });
    await run(() => editor.commands.setTextSelection({ from: 1, to: 3 }));
    expect(button(name)).toHaveAttribute('aria-pressed', 'false');

    await user.click(button(name));

    expect(onChange).toHaveBeenLastCalledWith(html);
    await waitFor(() => expect(button(name)).toHaveAttribute('aria-pressed', 'true'));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('counts a list without text as empty', async () => {
    const { user, onChange } = await renderEditor();

    await user.click(button('Bulleted list'));

    expect(onChange).toHaveBeenLastCalledWith('');
    // The empty list stays, to type in
    await waitFor(() => expect(button('Bulleted list')).toHaveAttribute('aria-pressed', 'true'));
  });

  it('is one tab stop, with arrow keys between the buttons', async () => {
    const { user } = await renderEditor();

    act(() => button('Bold').focus());
    await user.keyboard('{ArrowRight}');
    expect(button('Italic')).toHaveFocus();
    expect(button('Italic')).toHaveAttribute('tabindex', '0');
    expect(button('Bold')).toHaveAttribute('tabindex', '-1');
    await user.keyboard('{Home}{ArrowLeft}');
    expect(button('Code block')).toHaveFocus();
  });

  it('only offers inline formatting with inlineOnly', async () => {
    await renderEditor({ inlineOnly: true });

    const names = within(screen.getByRole('toolbar', { name: 'Formatting' }))
      .getAllByRole('button')
      .map((element) => element.getAttribute('aria-label'));
    expect(names).toEqual(['Bold', 'Italic', 'Underline', 'Strikethrough', 'Link']);
  });
});

describe('Editor links', () => {
  it('links the selected text, adding https://', async () => {
    const { user, editor, onChange, onSubmit } = await renderEditor({ initial: '<p>Hi</p>' });
    await run(() => editor.commands.setTextSelection({ from: 1, to: 3 }));

    await user.click(button('Link'));
    await user.type(screen.getByLabelText('Link address'), 'example.com{Enter}');

    expect(onChange.mock.lastCall[0]).toMatch(/^<p><a [^>]*href="https:\/\/example.com"[^>]*>Hi</);
    expect(onSubmit).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('inserts the address when nothing is selected, and text after it is not linked', async () => {
    const { user, editor, onChange } = await renderEditor();

    await user.click(button('Link'));
    await user.type(screen.getByLabelText('Link address'), 'example.com');
    await user.click(button('Apply'));
    await run(() => editor.view.dispatch(editor.state.tr.insertText(' ok')));

    expect(onChange.mock.lastCall[0]).toMatch(/>example.com<\/a> ok<\/p>$/);
  });

  it('refuses addresses that are not web or email links', async () => {
    const { user, onChange } = await renderEditor();

    await user.click(button('Link'));
    await user.type(screen.getByLabelText('Link address'), 'javascript:alert(1){Enter}');

    expect(screen.getByText('Enter a valid address, like example.com')).toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('removes a link', async () => {
    const { user, editor, onChange } = await renderEditor({
      initial: '<p><a href="https://example.com">Hi</a></p>',
    });
    await run(() => editor.commands.setTextSelection(2));

    await user.click(button('Link'));
    expect(screen.getByLabelText('Link address')).toHaveValue('https://example.com');
    await user.click(button('Remove'));

    expect(onChange).toHaveBeenLastCalledWith('<p>Hi</p>');
  });
});
