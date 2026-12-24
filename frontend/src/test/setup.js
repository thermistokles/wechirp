// Runs before every test file (see vite.config.js)
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach } from 'vitest';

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

installFakeApi();

beforeEach(() => {
  resetApi();
});

afterEach(() => {
  cleanup();
  queryClient.clear();
  localStorage.clear();
  sessionStorage.clear();
});
