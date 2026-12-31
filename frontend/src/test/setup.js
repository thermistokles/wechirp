// Runs before every test file (see vite.config.js)
import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterEach, beforeEach } from 'vitest';

import { dismissAll } from '../notifications/notify';
import { queryClient } from '../queries/queryClient';
import { resetApi, installFakeApi } from './fakeApi';

// Browser features jsdom doesn't have
window.matchMedia ??= (query) => ({
  matches: false,
  media: query,
  onchange: null,
  addEventListener() {},
  removeEventListener() {},
  addListener() {},
  removeListener() {},
  dispatchEvent: () => false,
});

class FakeIntersectionObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}
window.IntersectionObserver ??= FakeIntersectionObserver;
window.scrollTo ??= () => {};
// ProseMirror (the editor) measures text positions
Range.prototype.getBoundingClientRect ??= () => new DOMRect();
Range.prototype.getClientRects ??= () => [];
document.elementFromPoint ??= () => null;
// Previews of chosen photos. Vitest's own version can't read jsdom's files.
let nextObjectUrl = 1;
URL.createObjectURL = () => `blob:test/${nextObjectUrl++}`;
URL.revokeObjectURL = () => {};

// Pages and the editor load on demand, which can take over a second (the default limit) when all
// test files run at once
configure({ asyncUtilTimeout: 4000 });

installFakeApi();

beforeEach(() => {
  resetApi();
});

afterEach(() => {
  cleanup();
  queryClient.clear();
  dismissAll();
  localStorage.clear();
  sessionStorage.clear();
});
