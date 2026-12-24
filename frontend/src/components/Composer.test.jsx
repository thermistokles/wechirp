import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import Composer from './Composer';
import { logIn, renderWithProviders } from '../test/render';

beforeEach(() => logIn());

function renderComposer(props = {}) {
  const onSubmit = props.onSubmit ?? vi.fn().mockResolvedValue({});
  const view = renderWithProviders(
    <Composer placeholder="What's happening?" submitLabel="Post" onSubmit={onSubmit} {...props} />,
  );
  return { ...view, onSubmit };
}

// The editor is loaded lazily, so wait for it
const findEditor = () => screen.findByRole('textbox', { name: "What's happening?" });

// Typing into the editor. ProseMirror reads typed text back from the DOM, which jsdom
// doesn't support well enough (user.type has no effect), so insert the text as an
// editor transaction instead. Tiptap puts the editor on its element.
async function typeInto(editorElement, text) {
  await act(async () => {
    const { view } = editorElement.editor;
    view.dispatch(view.state.tr.insertText(text));
  });
}

describe('Composer', () => {
  it('shows a placeholder until the editor loads, then the editor', async () => {
    renderComposer();

    expect(await findEditor()).toHaveAttribute('contenteditable', 'true');
  });

  it('disables the submit button while the editor is empty', async () => {
    renderComposer();
    await findEditor();

    expect(screen.getByRole('button', { name: 'Post' })).toBeDisabled();
  });

  it('sends the text as HTML, then clears the editor', async () => {
    const { user, onSubmit } = renderComposer();
    const editor = await findEditor();

    await typeInto(editor, 'Hello there');
    const button = screen.getByRole('button', { name: 'Post' });
    expect(button).toBeEnabled();
    await user.click(button);

    expect(onSubmit).toHaveBeenCalledWith('<p>Hello there</p>');
    await waitFor(() => expect(editor).toHaveTextContent(''));
    expect(screen.getByRole('button', { name: 'Post' })).toBeDisabled();
  });

  it('keeps the text when sending fails, so it can be sent again', async () => {
    const onSubmit = vi.fn().mockRejectedValue(new Error('offline'));
    const { user } = renderComposer({ onSubmit });
    const editor = await findEditor();

    await typeInto(editor, 'Try again later');
    await user.click(screen.getByRole('button', { name: 'Post' }));

    expect(onSubmit).toHaveBeenCalled();
    expect(editor).toHaveTextContent('Try again later');
    expect(screen.getByRole('button', { name: 'Post' })).toBeEnabled();
  });

  it('counts down near the limit and blocks text over it', async () => {
    const { onSubmit } = renderComposer({ maxLength: 30 });
    const editor = await findEditor();

    await typeInto(editor, 'a'.repeat(5));
    // Far from the limit: no number yet
    expect(screen.queryByText(/characters left/)).not.toBeInTheDocument();

    await typeInto(editor, 'a'.repeat(20));
    expect(screen.getByRole('status')).toHaveTextContent('5 characters left');
    expect(screen.getByRole('button', { name: 'Post' })).toBeEnabled();

    await typeInto(editor, 'a'.repeat(7));
    expect(screen.getByRole('status')).toHaveTextContent('-2 characters over the limit');
    const button = screen.getByRole('button', { name: 'Post' });
    expect(button).toBeDisabled();
    // Submitting another way (e.g. Enter in a form field) is refused too
    fireEvent.submit(button.closest('form'));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('shows the pending label while sending', async () => {
    renderComposer({ isSubmitting: true, pendingLabel: 'Posting...' });
    const editor = await findEditor();

    await typeInto(editor, 'Hi');

    expect(screen.getByRole('button', { name: 'Posting...' })).toBeDisabled();
  });
});
