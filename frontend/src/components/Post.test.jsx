import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import PostList from './PostList';
import { queryClient } from '../queries/queryClient';
import { postKeys, useFeed } from '../queries/posts';
import { makePost, users } from '../test/data';
import { mockApi, neverResolves, requests } from '../test/fakeApi';
import { alice, bob, logIn, renderWithProviders } from '../test/render';

// Counts how often each post's text renders, to check that a like re-renders one post only
const renders = vi.hoisted(() => new Map());
vi.mock('./RichText', async (importOriginal) => {
  const { default: RichText } = await importOriginal();
  return {
    default: (props) => {
      renders.set(props.html, (renders.get(props.html) ?? 0) + 1);
      return <RichText {...props} />;
    },
  };
});

function Feed() {
  return <PostList query={useFeed('following')} emptyState={<p>Nothing here</p>} />;
}

// Puts the posts in the feed cache, as a loaded first page, and renders the feed
function renderFeed(posts) {
  queryClient.setQueryData(postKeys.following, {
    pages: [{ posts, nextCursor: null }],
    pageParams: [null],
  });
  return renderWithProviders(<Feed />);
}

const likeButton = (article) => within(article).getByRole('button', { name: /^Like/ });

beforeEach(() => {
  logIn(alice);
  renders.clear();
});

describe('Post', () => {
  it('shows the author, how long ago, and the content', () => {
    renderFeed([makePost({ content: '<p>Hello <strong>world</strong></p>' })]);

    const article = screen.getByRole('article', { name: 'Post by bob' });
    expect(within(article).getByRole('link', { name: 'bob' })).toHaveAttribute(
      'href',
      `/users/${bob.id}`,
    );
    expect(within(article).getByText('5m')).toBeInTheDocument();
    expect(within(article).getByText('world').tagName).toBe('STRONG');
  });

  it('removes scripts and event handlers from the content', () => {
    renderFeed([
      makePost({
        content: '<p>Hi</p><script>window.hacked = true</script><img src=x onerror="alert(1)">',
      }),
    ]);

    const article = screen.getByRole('article');
    expect(article.querySelector('script')).toBeNull();
    expect(article.querySelector('img')).toBeNull();
    expect(article.querySelector('[onerror]')).toBeNull();
    expect(within(article).getByText('Hi')).toBeInTheDocument();
  });

  it('shows a like at once, before the server answers', async () => {
    mockApi('PATCH', '/post', neverResolves);
    const post = makePost({ likes: [bob.id] });
    const { user } = renderFeed([post]);

    const button = likeButton(screen.getByRole('article'));
    expect(button).toHaveAttribute('aria-pressed', 'false');
    expect(button).toHaveAccessibleName('Like, 1 like');

    await user.click(button);

    expect(button).toHaveAttribute('aria-pressed', 'true');
    expect(button).toHaveAccessibleName('Like, 2 likes');
    expect(button).toBeEnabled();
    const request = requests.find((r) => r.method === 'PATCH');
    expect(request.params).toEqual({ action: 'like' });
    // The backend takes the user from the token, so only the post is sent
    expect(request.body).toEqual({ post_id: post.id });
  });

  it('unlikes a post the user liked', async () => {
    mockApi('PATCH', '/post', () => [200, { message: 'Post unliked' }]);
    const { user } = renderFeed([makePost({ likes: [alice.id] })]);

    const button = likeButton(screen.getByRole('article'));
    await user.click(button);

    expect(button).toHaveAttribute('aria-pressed', 'false');
    expect(button).toHaveAccessibleName('Like, 0 likes');
    expect(requests.find((r) => r.method === 'PATCH').params).toEqual({ action: 'unlike' });
  });

  it('changes the like back and says so when the request fails', async () => {
    mockApi('PATCH', '/post', () => [500, { error: 'Server error' }]);
    // The failure makes the feed refresh
    mockApi('GET', '/post', () => [200, { next: null, previous: null, results: [post] }]);
    const post = makePost();
    const { user } = renderFeed([post]);

    const button = likeButton(screen.getByRole('article'));
    await user.click(button);

    expect(await screen.findByRole('alert')).toHaveTextContent('Server error');
    expect(button).toHaveAttribute('aria-pressed', 'false');
    expect(button).toHaveAccessibleName('Like, 0 likes');
  });

  it('re-renders only the post that was liked', async () => {
    mockApi('PATCH', '/post', () => [200, { message: 'Post liked' }]);
    const posts = [
      makePost({ content: '<p>one</p>' }),
      makePost({ content: '<p>two</p>' }),
      makePost({ content: '<p>three</p>' }),
    ];
    const { user } = renderFeed(posts);
    const before = new Map(renders);

    await user.click(likeButton(screen.getAllByRole('article')[1]));
    await waitFor(() => expect(requests.some((r) => r.method === 'PATCH')).toBe(true));

    expect(renders.get('<p>one</p>')).toBe(before.get('<p>one</p>'));
    expect(renders.get('<p>three</p>')).toBe(before.get('<p>three</p>'));
    expect(renders.get('<p>two</p>')).toBeGreaterThan(before.get('<p>two</p>'));
    // A like doesn't download the feed again
    expect(requests.some((r) => r.method === 'GET' && r.path === '/post')).toBe(false);
  });

  it('shows who liked the post, without changing the like', async () => {
    mockApi('GET', '/users', () => [
      200,
      [...users(), { id: 3, username: 'carol', following: [], created_at: '2026-01-03T00:00:00Z' }],
    ]);
    const { user } = renderFeed([makePost({ likes: [alice.id, bob.id] })]);

    await user.click(screen.getByRole('button', { name: 'View likes' }));

    const dialog = await screen.findByRole('dialog', { name: 'Liked by' });
    await within(dialog).findByText('bob');
    const names = within(dialog).getAllByRole('link');
    expect(names.map((link) => link.textContent)).toEqual(['alice', 'bob']);
    // Only bob: alice can't follow herself
    expect(within(dialog).getAllByRole('button', { name: 'Follow' })).toHaveLength(1);
    expect(requests.some((r) => r.method === 'PATCH')).toBe(false);

    await user.click(within(dialog).getByRole('link', { name: 'bob' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('has no list of likes when nobody liked the post', () => {
    renderFeed([makePost()]);

    expect(screen.queryByRole('button', { name: 'View likes' })).not.toBeInTheDocument();
  });

  it('opens the replies and loads them for this post', async () => {
    const post = makePost({ comment_count: 1 });
    mockApi('GET', '/comment', () => [
      200,
      [
        {
          id: 1,
          user: alice,
          content: '<p>Nice one</p>',
          created_at: new Date().toISOString(),
        },
      ],
    ]);
    const { user } = renderFeed([post]);

    const comments = screen.getByRole('button', { name: /^Comments/ });
    expect(comments).toHaveAttribute('aria-expanded', 'false');
    await user.click(comments);

    expect(comments).toHaveAttribute('aria-expanded', 'true');
    expect(await screen.findByText('Nice one')).toBeInTheDocument();
    expect(requests.find((r) => r.path === '/comment').params).toEqual({ post_id: post.id });
  });

  it('says when there are no replies yet', async () => {
    mockApi('GET', '/comment', () => [200, []]);
    const { user } = renderFeed([makePost()]);

    await user.click(screen.getByRole('button', { name: /^Comments/ }));

    expect(await screen.findByText('No replies yet. Be the first to reply.')).toBeInTheDocument();
  });
});

describe('PostList', () => {
  it('shows the empty state when there are no posts', () => {
    renderFeed([]);

    expect(screen.getByText('Nothing here')).toBeInTheDocument();
  });

  it('offers to load more when there is another page', async () => {
    const first = makePost({ content: '<p>first page</p>' });
    const second = makePost({ content: '<p>second page</p>' });
    mockApi('GET', '/post', (request) => {
      expect(request.params).toEqual({ cursor: 'abc', feed: 'following' });
      return [200, { next: null, previous: null, results: [second] }];
    });
    queryClient.setQueryData(postKeys.following, {
      pages: [{ posts: [first], nextCursor: 'abc' }],
      pageParams: [null],
    });
    const { user } = renderWithProviders(<Feed />);

    await user.click(screen.getByRole('button', { name: 'Show more posts' }));

    expect(await screen.findByText('second page')).toBeInTheDocument();
    expect(screen.getByText('first page')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Show more posts' })).not.toBeInTheDocument();
  });
});
