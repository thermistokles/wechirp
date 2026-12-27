import { screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import WhoToFollow from './WhoToFollow';
import { users } from '../test/data';
import { mockApi, requests } from '../test/fakeApi';
import { alice, logIn, renderWithProviders } from '../test/render';

const suggestion = (id, username, reason) => ({
  id,
  username,
  reason,
  avatar: null,
  created_at: '2026-01-02T00:00:00Z',
});

const suggestions = [
  suggestion(11, 'carol', 'Followed by bob and 2 others'),
  suggestion(12, 'dave', 'Follows you'),
  suggestion(13, 'erin', 'Popular on WeChirp'),
  suggestion(14, 'frank', 'Popular on WeChirp'),
];

const followButtons = () => screen.findAllByRole('button', { name: 'Follow' });

beforeEach(() => {
  logIn(alice);
  mockApi('GET', '/users', () => [200, users()]);
});

describe('WhoToFollow', () => {
  it('shows the first three recommendations in order, with the reasons', async () => {
    mockApi('GET', '/recommendations/users', () => [200, suggestions]);
    renderWithProviders(<WhoToFollow />);

    expect(await followButtons()).toHaveLength(3);
    const names = screen.getAllByText(/^(carol|dave|erin|frank)$/).map((el) => el.textContent);
    expect(names).toEqual(['carol', 'dave', 'erin']);
    expect(screen.getByText('Followed by bob and 2 others')).toBeInTheDocument();
    expect(screen.getByText('Follows you')).toBeInTheDocument();
  });

  it('replaces someone you follow at once, then asks for new recommendations', async () => {
    mockApi('GET', '/recommendations/users', () => [200, suggestions]);
    mockApi('PATCH', '/users', () => [200, { message: 'User followed' }]);
    const { user } = renderWithProviders(<WhoToFollow />);
    const [first] = await followButtons();
    await waitFor(() => expect(requests.some((r) => r.path === '/users')).toBe(true));

    await user.click(first);

    await waitFor(() => expect(screen.queryByText('carol')).not.toBeInTheDocument());
    expect(screen.getByText('frank')).toBeInTheDocument();
    await waitFor(() =>
      expect(requests.filter((r) => r.path === '/recommendations/users')).toHaveLength(2),
    );
  });

  it('says so when there is no one left to follow', async () => {
    mockApi('GET', '/recommendations/users', () => [200, []]);
    renderWithProviders(<WhoToFollow />);
    expect(await screen.findByText(/following everyone/)).toBeInTheDocument();
  });
});
