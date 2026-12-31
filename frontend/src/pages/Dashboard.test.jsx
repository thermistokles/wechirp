import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { queryClient } from '../queries/queryClient';
import { countNewComment, postKeys, refreshPosts } from '../queries/posts';
import { makePost, postPage, users } from '../test/data';
import { mockApi, requests } from '../test/fakeApi';
import { alice, logIn, renderApp } from '../test/render';

const ranked = makePost({ content: '<p>ranked post</p>' });
const followed = makePost({ content: '<p>followed post</p>' });

const photo = new File(['pixels'], 'photo.jpg', { type: 'image/jpeg' });

const requestsTo = (path) => requests.filter((r) => r.method === 'GET' && r.path === path);
const tab = (name) => screen.findByRole('tab', { name });

beforeEach(() => {
  logIn(alice);
  mockApi('GET', '/users', () => [200, users()]);
  mockApi('GET', '/recommendations/users', () => [200, []]);
  mockApi('GET', '/recommendations/posts', () => [200, postPage([ranked])]);
  mockApi('GET', '/post', () => [200, postPage([followed])]);
  mockApi('GET', '/promotions', () => [200, []]);
});

describe('Home', () => {
  it('opens with "For you", without loading the other feed', async () => {
    renderApp('/dashboard');

    expect(await screen.findByText('ranked post')).toBeInTheDocument();
    expect(await tab('For you')).toHaveAttribute('aria-selected', 'true');
    expect(requestsTo('/post')).toHaveLength(0);
  });

  it('switches to "Following", and keeps the tab in the address', async () => {
    const { user, router } = renderApp('/dashboard');

    await user.click(await tab('Following'));

    const panel = await screen.findByRole('tabpanel', { name: 'Following' });
    expect(await within(panel).findByText('followed post')).toBeInTheDocument();
    expect(screen.queryByText('ranked post')).not.toBeInTheDocument();
    expect(requestsTo('/post')[0].params).toEqual({ feed: 'following' });
    expect(router.state.location.search).toBe('?feed=following');

    await user.click(await tab('For you'));
    expect(await screen.findByText('ranked post')).toBeInTheDocument();
    expect(router.state.location.search).toBe('');
  });

  it('opens the tab in the address, or the first if there is no such tab', async () => {
    const { unmount } = renderApp('/dashboard?feed=following');
    expect(await screen.findByText('followed post')).toBeInTheDocument();
    expect(requestsTo('/recommendations/posts')).toHaveLength(0);
    unmount();

    renderApp('/dashboard?feed=nonsense');
    expect(await screen.findByText('ranked post')).toBeInTheDocument();
  });

  it('shows your new post, by opening "Following"', async () => {
    mockApi('POST', '/media', () => [201, { id: 1, url: 'http://api.test/p.webp' }]);
    mockApi('POST', '/post', ({ body }) => [201, makePost(body)]);
    const { user } = renderApp('/dashboard');
    await screen.findByText('ranked post');

    await user.upload(await screen.findByTestId('file-input'), [photo]);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Post' })).toBeEnabled());
    await user.click(screen.getByRole('button', { name: 'Post' }));

    expect(await screen.findByText('followed post')).toBeInTheDocument();
    expect(await tab('Following')).toHaveAttribute('aria-selected', 'true');
  });

  it('shows a post once when two pages have it', async () => {
    mockApi('GET', '/recommendations/posts', ({ params }) => [
      200,
      params.cursor
        ? postPage([ranked, followed])
        : { ...postPage([ranked]), next: 'http://api.test/api/recommendations/posts?cursor=20' },
    ]);
    const { user } = renderApp('/dashboard');

    await user.click(await screen.findByRole('button', { name: 'Show more posts' }));

    expect(await screen.findByText('followed post')).toBeInTheDocument();
    expect(screen.getAllByText('ranked post')).toHaveLength(1);
  });

  it('does not rank "For you" again after a comment, but counts it', async () => {
    renderApp('/dashboard');
    await screen.findByText('ranked post');

    countNewComment(queryClient, ranked.id);
    refreshPosts(queryClient);

    expect(queryClient.getQueryState(postKeys.forYou).isInvalidated).toBe(false);
    const [page] = queryClient.getQueryData(postKeys.forYou).pages;
    expect(page.posts[0].comment_count).toBe(1);
    expect(requestsTo('/recommendations/posts')).toHaveLength(1);
  });
});
