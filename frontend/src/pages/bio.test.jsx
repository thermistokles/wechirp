import { act, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { postPage, users } from '../test/data';
import { mockApi, requests } from '../test/fakeApi';
import { alice, logIn, renderApp } from '../test/render';
import { bioToHtml, getBioLength } from '../utils/bio';

const account = { ...alice, created_at: '2026-01-01T00:00:00Z' };

beforeEach(() => {
  logIn();
  mockApi('GET', '/users', () => [200, users()]);
});

async function renderSettings(bio) {
  mockApi('GET', '/user/me/', () => [200, { ...account, bio }]);
  const view = renderApp('/settings');
  const { editor } = await screen.findByRole('textbox', { name: 'Bio' });
  return { ...view, editor };
}

describe('bio in the settings', () => {
  it('saves formatted text as HTML', async () => {
    const { user, editor } = await renderSettings('<p>Hello</p>');
    mockApi('PATCH', '/user/me/', ({ body }) => {
      const saved = { ...account, ...body };
      // The page loads the account again after saving
      mockApi('GET', '/user/me/', () => [200, saved]);
      return [200, saved];
    });
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();

    act(() => editor.commands.selectAll());
    await user.click(screen.getByRole('button', { name: 'Bold' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Your profile has been saved.')).toBeInTheDocument();
    expect(requests.find((r) => r.method === 'PATCH').body.bio).toBe(
      '<p><strong>Hello</strong></p>',
    );
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  });

  it('opens an older plain-text bio unchanged', async () => {
    const { editor } = await renderSettings('a < b\nsecond line');

    expect(editor.getText({ blockSeparator: '\n' })).toBe('a < b\nsecond line');
    expect(screen.getByText('17/160 · Shown on your profile')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  });

  it('does not save a bio over the limit', async () => {
    const { user, editor } = await renderSettings('');

    await act(async () => editor.view.dispatch(editor.state.tr.insertText('x'.repeat(161))));
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(screen.getByText(/Use 160 characters or fewer/)).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole('textbox', { name: 'Bio' })).toHaveAttribute('aria-invalid', 'true'),
    );
    expect(requests.some((r) => r.method === 'PATCH')).toBe(false);
  });
});

describe('bio on the profile', () => {
  it('shows the formatting, without unsafe markup', async () => {
    mockApi('GET', '/user/1/', () => [
      200,
      { ...account, bio: '<p>I am <strong>alice</strong><img src=x onerror="alert(1)"></p>' },
    ]);
    mockApi('GET', '/post', () => [200, postPage([])]);
    renderApp('/users/1');

    const bold = await screen.findByText('alice', { selector: 'strong' });
    expect(bold.closest('section').querySelector('img')).toBeNull();
  });
});

describe('bio helpers', () => {
  it('turns plain text into paragraphs and leaves HTML alone', () => {
    expect(bioToHtml('')).toBe('');
    expect(bioToHtml('I <3 cats & dogs\nbye')).toBe('<p>I &lt;3 cats &amp; dogs</p><p>bye</p>');
    expect(bioToHtml('<p>Hi</p>')).toBe('<p>Hi</p>');
  });

  it('counts text and line breaks, not tags', () => {
    expect(getBioLength('<p><strong>a</strong>&amp;<br>b</p><p>c</p>')).toBe(6);
  });
});
