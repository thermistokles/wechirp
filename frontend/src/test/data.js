// Sample API data for tests
import { alice, bob } from './render';

let nextId = 100;

export const makePost = (overrides = {}) => ({
  id: nextId++,
  user: bob,
  content: '<p>Hello from bob</p>',
  media: [],
  likes: [],
  comment_count: 0,
  created_at: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
  updated_at: new Date().toISOString(),
  ...overrides,
});

// GET /post answer: one page with no more after it
export const postPage = (posts) => ({ next: null, previous: null, results: posts });

// GET /users answer: alice follows nobody yet
export const users = () => [
  { ...alice, following: [], created_at: '2026-01-01T00:00:00Z' },
  { ...bob, following: [], created_at: '2026-01-02T00:00:00Z' },
];
