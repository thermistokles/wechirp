import { createEvent, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { makePost, postPage, users } from '../test/data';
import { mockApi, neverResolves, requests } from '../test/fakeApi';
import { alice, bob, logIn, renderApp } from '../test/render';

const makeFile = (name = 'photo.jpg', type = 'image/jpeg') => new File(['pixels'], name, { type });

let posts;
beforeEach(() => {
  logIn();
  posts = [];
  let nextId = 1;
  mockApi('GET', '/users', () => [200, users()]);
  mockApi('GET', '/post', () => [200, postPage(posts)]);
  mockApi('POST', '/media', () => [201, { id: nextId++, url: 'http://api.test/p.webp' }]);
});

async function renderDashboard() {
  const view = renderApp('/dashboard');
  await screen.findByRole('textbox', { name: "What's happening?" });
  return view;
}

const sent = (method, path) => requests.filter((r) => r.method === method && r.path === path);
const postButton = () => screen.getByRole('button', { name: 'Post' });
const chooseFiles = (user, files) => user.upload(screen.getByTestId('photo-input'), files);

describe('photos in a new post', () => {
  it('posts photos with their descriptions, without needing text', async () => {
    mockApi('POST', '/post', ({ body }) => [201, makePost(body)]);
    const { user } = await renderDashboard();
    expect(postButton()).toBeDisabled();

    await chooseFiles(user, [makeFile('a.jpg'), makeFile('b.png', 'image/png')]);
    await waitFor(() => expect(postButton()).toBeEnabled());
    await user.type(screen.getByLabelText('Description of photo 2'), 'A cat');
    await user.click(postButton());

    await waitFor(() => expect(sent('POST', '/post')).toHaveLength(1));
    expect(sent('POST', '/post')[0].body).toEqual({
      content: '',
      media: [
        { id: 1, alt_text: '' },
        { id: 2, alt_text: 'A cat' },
      ],
    });
    expect(sent('POST', '/media')[0].body.get('file').name).toBe('a.jpg');
    // The composer is empty again, and the posted photos are not deleted
    await waitFor(() => expect(screen.queryByRole('list', { name: 'Photos to post' })).toBeNull());
    expect(requests.some((r) => r.method === 'DELETE')).toBe(false);
  });

  it('waits for the upload before posting', async () => {
    mockApi('POST', '/media', neverResolves);
    const { user } = await renderDashboard();

    await chooseFiles(user, makeFile());

    expect(await screen.findByRole('progressbar', { name: 'Uploading photo 1' })).toBeVisible();
    expect(postButton()).toBeDisabled();
  });

  it('shows why an upload failed and tries again', async () => {
    mockApi('POST', '/media', () => [400, { file: ["This photo can't be read."] }], { times: 1 });
    const { user } = await renderDashboard();

    await chooseFiles(user, makeFile());
    expect(await screen.findByText(/This photo can't be read/)).toBeInTheDocument();
    expect(postButton()).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(postButton()).toBeEnabled());
  });

  it('removes a photo, also from the server', async () => {
    mockApi('DELETE', '/media/1', () => [204, null]);
    const { user } = await renderDashboard();
    await chooseFiles(user, makeFile());
    await waitFor(() => expect(postButton()).toBeEnabled());

    await user.click(screen.getByRole('button', { name: 'Remove photo 1' }));

    expect(screen.queryByRole('list', { name: 'Photos to post' })).not.toBeInTheDocument();
    expect(postButton()).toBeDisabled();
    await waitFor(() => expect(sent('DELETE', '/media/1')).toHaveLength(1));
  });

  it('keeps the photos when posting fails', async () => {
    mockApi('POST', '/post', () => [500, { error: 'Server error' }]);
    const { user } = await renderDashboard();
    await chooseFiles(user, makeFile());
    await waitFor(() => expect(postButton()).toBeEnabled());

    await user.click(postButton());

    expect(await screen.findByText('Server error')).toBeInTheDocument();
    expect(screen.getByAltText('Preview of photo 1')).toBeInTheDocument();
    await waitFor(() => expect(postButton()).toBeEnabled());
  });

  it('takes at most four photos', async () => {
    const { user } = await renderDashboard();

    await chooseFiles(
      user,
      [1, 2, 3, 4, 5].map((n) => makeFile(`${n}.jpg`)),
    );

    expect(await screen.findByText('A post can have at most 4 photos.')).toBeInTheDocument();
    expect(screen.getAllByAltText(/Preview of photo/)).toHaveLength(4);
    expect(screen.getByRole('button', { name: 'Add photos' })).toBeDisabled();
  });

  it('adds pasted and dropped photos, but not other files', async () => {
    await renderDashboard();
    const editor = screen.getByRole('textbox', { name: "What's happening?" });

    fireEvent.paste(editor, { clipboardData: { files: [makeFile()], getData: () => '' } });
    expect(await screen.findByAltText('Preview of photo 1')).toBeInTheDocument();

    const drop = createEvent.drop(editor, {
      dataTransfer: { files: [makeFile(), makeFile('a.pdf', 'application/pdf')], types: ['Files'] },
    });
    fireEvent(editor, drop);
    // Otherwise the browser would open the file
    expect(drop.defaultPrevented).toBe(true);
    expect(await screen.findByAltText('Preview of photo 2')).toBeInTheDocument();
    expect(screen.getByText('Choose a JPEG, PNG or WebP photo.')).toBeInTheDocument();
    expect(screen.queryByAltText('Preview of photo 3')).not.toBeInTheDocument();
  });

  it('is not offered in replies', async () => {
    posts = [makePost()];
    mockApi('GET', '/comment', () => [200, []]);
    const { user } = await renderDashboard();

    await user.click(await screen.findByRole('button', { name: /^Comments/ }));
    await screen.findByRole('textbox', { name: 'Write a reply...' });

    expect(screen.getAllByRole('button', { name: 'Add photos' })).toHaveLength(1);
  });
});

describe('photos in the feed', () => {
  it('shows the photos of a post, linked to the whole photo', async () => {
    const photo = { kind: 'image', width: 800, height: 600, alt_text: '' };
    posts = [
      makePost({
        content: '',
        user: { ...bob, avatar: 'http://api.test/bob.webp' },
        media: [
          { ...photo, id: 1, url: 'http://api.test/1.webp', alt_text: 'A cat' },
          { ...photo, id: 2, url: 'http://api.test/2.webp' },
        ],
      }),
    ];
    await renderDashboard();

    const article = await screen.findByRole('article');
    expect(within(article).getByAltText('A cat')).toHaveAttribute('src', 'http://api.test/1.webp');
    expect(within(article).getByRole('link', { name: 'Photo 2 of 2' })).toHaveAttribute(
      'href',
      'http://api.test/2.webp',
    );
    expect(within(article).getByAltText('bob')).toHaveAttribute('src', 'http://api.test/bob.webp');
  });
});

describe('profile picture', () => {
  it('is uploaded, shown in the navigation, and removed', async () => {
    let account = { ...alice, bio: '', avatar: null, created_at: '2026-01-01T00:00:00Z' };
    const save = (avatar) => () => {
      account = { ...account, avatar };
      return [200, account];
    };
    mockApi('GET', '/user/me/', () => [200, account]);
    mockApi('PUT', '/user/me/avatar/', save('http://api.test/alice.webp'));
    mockApi('DELETE', '/user/me/avatar/', save(null));
    const { user } = renderApp('/settings');
    await screen.findByRole('button', { name: 'Add a picture' });

    await chooseFiles(user, makeFile());

    expect(await screen.findByText('Your profile picture has been saved.')).toBeInTheDocument();
    expect(sent('PUT', '/user/me/avatar/')[0].body.get('file').name).toBe('photo.jpg');
    // In the settings and in the navigation
    expect(screen.getAllByAltText('alice').length).toBeGreaterThan(1);
    expect(JSON.parse(localStorage.getItem('user')).avatar).toBe('http://api.test/alice.webp');

    await user.click(screen.getByRole('button', { name: 'Remove' }));

    expect(await screen.findByRole('button', { name: 'Add a picture' })).toBeInTheDocument();
    expect(screen.queryByAltText('alice')).not.toBeInTheDocument();
  });
});
