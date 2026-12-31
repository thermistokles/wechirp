import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { postPage } from '../test/data';
import { mockApi } from '../test/fakeApi';
import { alice, bob, logIn, renderApp } from '../test/render';

const carol = { id: 3, username: 'carol' };
const created_at = '2026-01-02T00:00:00Z';

const profile = (user, following_count, followers_count) => ({
  ...user,
  bio: '',
  avatar: null,
  created_at,
  following_count,
  followers_count,
  posts_count: 0,
});

// alice follows bob; bob and carol follow alice; carol follows bob
beforeEach(() => {
  logIn(alice);
  mockApi('GET', '/users', () => [
    200,
    [
      { ...alice, following: [2], created_at },
      { ...bob, following: [1], created_at },
      { ...carol, following: [1, 2], created_at },
    ],
  ]);
  mockApi('GET', '/post', () => [200, postPage([])]);
  mockApi('GET', '/recommendations/users', () => [200, []]);
  mockApi('GET', '/user/1/', () => [200, profile(alice, 1, 2)]);
  mockApi('GET', '/user/2/', () => [200, profile(bob, 1, 2)]);
  mockApi('GET', '/user/3/', () => [200, profile(carol, 2, 0)]);
});

async function openList(path, name) {
  const app = renderApp(path);
  await app.user.click(await screen.findByRole('button', { name }, { timeout: 5000 }));
  return { ...app, dialog: await screen.findByRole('dialog') };
}

const namesIn = (dialog) =>
  within(dialog)
    .queryAllByRole('link')
    .map((link) => link.textContent);

describe('Follow lists on the profile page', () => {
  it('shows who you follow, and closes', async () => {
    const { user, dialog } = await openList('/users/1', '1 Following');

    expect(dialog).toHaveAccessibleName('Following');
    await within(dialog).findByText('bob');
    expect(namesIn(dialog)).toEqual(['bob']);

    await user.click(within(dialog).getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('shows your followers, who can be followed back', async () => {
    mockApi('PATCH', '/users', () => [200, { message: 'User followed' }]);
    const { user, dialog } = await openList('/users/1', '2 Followers');

    await within(dialog).findByText('carol');
    expect(namesIn(dialog)).toEqual(['bob', 'carol']);

    await user.click(within(dialog).getByRole('button', { name: 'Follow' }));
    expect(await within(dialog).findAllByRole('button', { name: 'Unfollow' })).toHaveLength(2);
  });

  it("has no follow button for yourself in someone else's list", async () => {
    const { dialog } = await openList('/users/2', '1 Following');

    await within(dialog).findByText('alice');
    expect(within(dialog).queryByRole('button', { name: /follow/i })).not.toBeInTheDocument();
  });

  it('closes when you open a profile from the list', async () => {
    const { user, router, dialog } = await openList('/users/1', '2 Followers');

    await user.click(await within(dialog).findByRole('link', { name: 'carol' }));

    expect(router.state.location.pathname).toBe('/users/3');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('says so when a list is empty', async () => {
    const { dialog } = await openList('/users/3', '0 Followers');
    expect(await within(dialog).findByText('No followers yet')).toBeInTheDocument();
  });
});
