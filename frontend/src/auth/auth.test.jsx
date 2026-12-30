import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { makePost, postPage, users } from '../test/data';
import { mockApi, neverResolves, requests } from '../test/fakeApi';
import { alice, logIn, renderApp } from '../test/render';

const session = { access: 'access-1', refresh: 'refresh-1', user: alice };

// What the logged-in pages load: the feed and the people list
function mockAppData(posts = [makePost({ content: '<p>First post</p>' })]) {
  mockApi('GET', '/recommendations/posts', () => [200, postPage(posts)]);
  mockApi('GET', '/users', () => [200, users()]);
}

async function fillLogin(user, { username = 'alice', password = 'secret-pass' } = {}) {
  await user.type(await screen.findByLabelText(/Username/), username);
  await user.type(screen.getByLabelText(/^Password/), password);
}

describe('logging in', () => {
  it('sends visitors to the login page from a logged-in page', async () => {
    const { router } = renderApp('/dashboard');

    expect(await screen.findByRole('heading', { name: 'Sign in to WeChirp' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/login');
  });

  it('logs in, keeps the session and shows the feed', async () => {
    mockApi('POST', '/token/', () => [200, session]);
    mockAppData();
    const { user, router } = renderApp('/login');

    await fillLogin(user);
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByText('First post')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/dashboard');
    expect(requests.find((r) => r.path === '/token/').body).toEqual({
      username: 'alice',
      password: 'secret-pass',
    });
    // "Remember me" is on by default: the session survives closing the browser
    expect(localStorage.getItem('access_token')).toBe('access-1');
    // Later requests carry the token
    expect(requests.find((r) => r.path === '/recommendations/posts').headers.Authorization).toBe(
      'Bearer access-1',
    );
  });

  it('keeps the session only until the browser closes without "Remember me"', async () => {
    mockApi('POST', '/token/', () => [200, session]);
    mockAppData();
    const { user } = renderApp('/login');

    await fillLogin(user);
    await user.click(screen.getByRole('checkbox', { name: 'Remember me' }));
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    await screen.findByText('First post');
    expect(sessionStorage.getItem('access_token')).toBe('access-1');
    expect(localStorage.getItem('access_token')).toBeNull();
  });

  it('shows the server error for a wrong password, and clears it when typing again', async () => {
    mockApi('POST', '/token/', () => [
      401,
      { detail: 'No active account found with the given credentials' },
    ]);
    const { user, router } = renderApp('/login');

    await fillLogin(user, { password: 'wrong' });
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(
      await screen.findByText('No active account found with the given credentials'),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/login');
    expect(localStorage.getItem('access_token')).toBeNull();

    await user.type(screen.getByLabelText(/^Password/), 'x');
    expect(screen.queryByText(/No active account/)).not.toBeInTheDocument();
  });

  it('checks for empty fields before sending anything', async () => {
    const { user } = renderApp('/login');

    await user.click(await screen.findByRole('button', { name: 'Sign in' }));

    expect(screen.getByText('Enter your username')).toBeInTheDocument();
    expect(screen.getByText('Enter your password')).toBeInTheDocument();
    expect(requests).toHaveLength(0);
  });

  it('shows that it is signing in and stops a second submit', async () => {
    mockApi('POST', '/token/', neverResolves);
    const { user } = renderApp('/login');

    await fillLogin(user);
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(screen.getByRole('button', { name: 'Signing in...' })).toBeDisabled();
  });
});

describe('registering', () => {
  it('checks that the passwords match', async () => {
    const { user } = renderApp('/register');

    await user.type(await screen.findByLabelText(/Username/), 'carol');
    await user.type(screen.getByLabelText(/Email address/), 'carol@example.com');
    await user.type(screen.getByLabelText(/^Password/), 'long-enough-1');
    await user.type(screen.getByLabelText(/Confirm password/), 'something-else');
    await user.click(screen.getByRole('button', { name: 'Sign up' }));

    expect(screen.getByText('Passwords do not match')).toBeInTheDocument();
    expect(requests).toHaveLength(0);
  });

  it('creates the account, then logs in with it', async () => {
    const carol = { id: 3, username: 'carol', email: 'carol@example.com' };
    mockApi('POST', '/register/', () => [201, { username: 'carol', email: 'carol@example.com' }]);
    mockApi('POST', '/token/', () => [200, { ...session, user: carol }]);
    mockAppData([]);
    const { user, router } = renderApp('/register');

    await user.type(await screen.findByLabelText(/Username/), 'carol');
    await user.type(screen.getByLabelText(/Email address/), 'carol@example.com');
    await user.type(screen.getByLabelText(/^Password/), 'long-enough-1');
    await user.type(screen.getByLabelText(/Confirm password/), 'long-enough-1');
    await user.click(screen.getByRole('button', { name: 'Sign up' }));

    expect(await screen.findByText('No posts yet')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/dashboard');
    expect(requests.map((r) => `${r.method} ${r.path}`).slice(0, 2)).toEqual([
      'POST /register/',
      'POST /token/',
    ]);
  });

  it('shows errors from the server next to the field', async () => {
    mockApi('POST', '/register/', () => [
      400,
      { username: ['A user with that username already exists.'] },
    ]);
    const { user } = renderApp('/register');

    await user.type(await screen.findByLabelText(/Username/), 'alice');
    await user.type(screen.getByLabelText(/Email address/), 'alice@example.com');
    await user.type(screen.getByLabelText(/^Password/), 'long-enough-1');
    await user.type(screen.getByLabelText(/Confirm password/), 'long-enough-1');
    await user.click(screen.getByRole('button', { name: 'Sign up' }));

    expect(
      await screen.findByText('A user with that username already exists.'),
    ).toBeInTheDocument();
  });
});

describe('a logged-in session', () => {
  it('sends logged-in users from the login page to the dashboard', async () => {
    logIn();
    mockAppData();
    const { router } = renderApp('/login');

    await screen.findByText('First post');
    expect(router.state.location.pathname).toBe('/dashboard');
  });

  it('refreshes an expired access token and retries the request', async () => {
    logIn();
    mockAppData();
    // The first feed request finds the access token expired
    mockApi(
      'GET',
      '/recommendations/posts',
      () => [401, { detail: 'Token is invalid or expired' }],
      { times: 1 },
    );
    mockApi('POST', '/token/refresh/', (request) => {
      expect(request.body).toEqual({ refresh: 'refresh-1' });
      return [200, { access: 'access-2', refresh: 'refresh-2' }];
    });
    renderApp('/dashboard');

    expect(await screen.findByText('First post')).toBeInTheDocument();
    const feedRequests = requests.filter((r) => r.path === '/recommendations/posts');
    expect(feedRequests.at(-1).headers.Authorization).toBe('Bearer access-2');
    // The backend rotates refresh tokens, so the new one is kept
    expect(localStorage.getItem('access_token')).toBe('access-2');
    expect(localStorage.getItem('refresh_token')).toBe('refresh-2');
  });

  it('logs out when the session can no longer be refreshed', async () => {
    logIn();
    mockApi('GET', '/recommendations/posts', () => [
      401,
      { detail: 'Token is invalid or expired' },
    ]);
    mockApi('GET', '/users', () => [401, { detail: 'Token is invalid or expired' }]);
    mockApi('POST', '/token/refresh/', () => [401, { detail: 'Token is blacklisted' }]);
    const { router } = renderApp('/dashboard');

    expect(await screen.findByRole('heading', { name: 'Sign in to WeChirp' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/login');
    expect(localStorage.getItem('access_token')).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
    // An expired session needs no error message
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('logs out from the menu and forgets the session', async () => {
    logIn();
    mockAppData();
    const { user, router } = renderApp('/dashboard');

    await screen.findByText('First post');
    const nav = screen.getByRole('navigation', { name: 'Main' });
    await user.click(within(nav.parentElement).getByRole('button', { name: 'Log out' }));

    expect(await screen.findByRole('heading', { name: /Say it short/ })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/');
    expect(localStorage.getItem('access_token')).toBeNull();
    expect(localStorage.getItem('refresh_token')).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
  });
});
