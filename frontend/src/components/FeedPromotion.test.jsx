import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { makePost, postPage, users } from '../test/data';
import { mockApi, requests } from '../test/fakeApi';
import { alice, logIn, renderApp } from '../test/render';

const makePromotion = (id, changes) => ({
  id,
  company_name: `Company ${id}`,
  avatar: null,
  text: `Ad text ${id}`,
  link: 'https://www.fieldlens.example/a',
  media: [],
  like_count: 3,
  liked: false,
  token: `token-${id}`,
  ...changes,
});
const posts = (count) => Array.from({ length: count }, () => makePost());
const actions = (id) =>
  requests.filter((r) => r.path === `/promotions/${id}`).map((r) => [r.params.action, r.body]);

// An IntersectionObserver that the test controls
let observers;
beforeEach(() => {
  observers = [];
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback) {
        this.callback = callback;
        observers.push(this);
      }
      observe(element) {
        this.element = element;
      }
      disconnect() {
        this.element = null;
      }
    },
  );
  logIn(alice);
  mockApi('GET', '/users', () => [200, users()]);
  mockApi('GET', '/recommendations/users', () => [200, []]);
  mockApi('GET', '/recommendations/posts', () => [200, postPage(posts(20))]);
  mockApi('GET', '/promotions', () => [200, [1, 2, 3].map((id) => makePromotion(id))]);
  mockApi('PATCH', '/promotions/1', () => [204, null]);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const findAd = () => screen.findByRole('article', { name: 'Ad by Company 1' });
const scrollTo = (ad, intersectionRatio) =>
  act(() =>
    observers
      .filter((observer) => observer.element?.contains(ad))
      .forEach((observer) => observer.callback([{ intersectionRatio }])),
  );
const wait = (ms) => act(() => vi.advanceTimersByTimeAsync(ms));

describe('ads in the feed', () => {
  it('shows one after every 8 posts, marked as an ad', async () => {
    renderApp('/dashboard');
    const ad = within(await findAd());

    const names = screen.getAllByRole('article').map((item) => item.getAttribute('aria-label'));
    expect(names).toHaveLength(22);
    expect([names[8], names[17]]).toEqual(['Ad by Company 1', 'Ad by Company 2']);
    expect(ad.getByText('Ad')).toBeInTheDocument();
  });

  it('shows just the posts when the ads fail', async () => {
    mockApi('GET', '/promotions', () => [500, null]);
    renderApp('/dashboard');

    expect(await screen.findAllByRole('article')).toHaveLength(20);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('likes and unlikes', async () => {
    const { user } = renderApp('/dashboard');
    const like = within(await findAd()).getByRole('button', { name: 'Like, 3 likes' });
    await user.click(like);
    expect(like).toHaveAccessibleName('Like, 4 likes');
    expect(like).toHaveAttribute('aria-pressed', 'true');
    await user.click(like);
    expect(like).toHaveAccessibleName('Like, 3 likes');
    await waitFor(() => expect(actions(1).map(([name]) => name)).toEqual(['like', 'unlike']));
  });

  it('takes a like back when it fails', async () => {
    mockApi('PATCH', '/promotions/1', () => [500, null]);
    const { user } = renderApp('/dashboard');
    const like = within(await findAd()).getByRole('button', { name: /^Like/ });
    await user.click(like);
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(like).toHaveAccessibleName('Like, 3 likes');
  });

  it('reports an opened link, also with the middle button', async () => {
    renderApp('/dashboard');
    const link = within(await findAd()).getByRole('link', { name: 'Visit fieldlens.example' });
    expect(link).toHaveAttribute('target', '_blank');

    fireEvent.click(link);
    await waitFor(() => expect(actions(1)).toEqual([['opened', { token: 'token-1' }]]));
    fireEvent(link, new MouseEvent('auxclick', { bubbles: true, button: 1 }));
    await waitFor(() => expect(actions(1)).toHaveLength(2));
    // The right button only opens a menu
    fireEvent(link, new MouseEvent('auxclick', { bubbles: true, button: 2 }));
    expect(actions(1)).toHaveLength(2);
  });

  it('reports a view once, after a second on screen', async () => {
    renderApp('/dashboard');
    const ad = await findAd();
    vi.useFakeTimers();

    scrollTo(ad, 0.6);
    await wait(900);
    scrollTo(ad, 0.2);
    await wait(2000);
    expect(actions(1)).toEqual([]);

    scrollTo(ad, 0.6);
    await wait(1100);
    expect(actions(1)).toEqual([['seen', { token: 'token-1' }]]);
    scrollTo(ad, 0.6);
    await wait(2000);
    expect(actions(1)).toHaveLength(1);
  });

  it("doesn't count time in a background tab", async () => {
    renderApp('/dashboard');
    const ad = await findAd();
    vi.useFakeTimers();
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);

    scrollTo(ad, 1);
    await wait(2000);
    expect(actions(1)).toEqual([]);

    hidden.mockRestore();
    fireEvent(document, new Event('visibilitychange'));
    await wait(1100);
    expect(actions(1)).toHaveLength(1);
  });
});
