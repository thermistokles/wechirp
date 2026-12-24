// A fake backend for tests. It replaces the Axios adapter (the part that sends the
// request), so the app's own request code still runs: the API modules, the token
// header and the refresh-on-401 interceptor in utils/api.js.
import axios, { AxiosError } from 'axios';

import api from '../utils/api';

let routes = [];
export let requests = [];

// Answers `METHOD path` (path without /api and without the query string) with
// respond(request), which returns [status, body]. Later calls for the same route win,
// and `times: 1` answers only once, e.g. a 401 before the real answer.
export function mockApi(method, path, respond, { times = Infinity } = {}) {
  routes.unshift({ method: method.toUpperCase(), path, respond, times });
}

// Sends a request that is never answered, to see a pending state
export const neverResolves = () => new Promise(() => {});

export function resetApi() {
  routes = [];
  requests = [];
}

async function fakeAdapter(config) {
  const url = new URL(config.url, 'http://api.test/api/');
  // `api` requests are relative; the token refresh uses a full URL
  const path = url.pathname.replace(/^.*\/api/, '');
  const request = {
    method: config.method.toUpperCase(),
    path,
    params: { ...Object.fromEntries(url.searchParams), ...config.params },
    body: typeof config.data === 'string' ? JSON.parse(config.data) : config.data,
    headers: config.headers,
  };
  requests.push(request);

  const route = routes.find(
    (candidate) =>
      candidate.times > 0 && candidate.method === request.method && candidate.path === path,
  );
  if (!route) throw new Error(`No fake answer for ${request.method} ${path}`);
  route.times -= 1;

  const [status, data] = await route.respond(request);
  const response = { data, status, statusText: '', headers: {}, config, request: {} };
  if (status >= 400) {
    throw new AxiosError(
      `Request failed with status ${status}`,
      'ERR_BAD_REQUEST',
      config,
      {},
      response,
    );
  }
  return response;
}

export function installFakeApi() {
  api.defaults.adapter = fakeAdapter;
  axios.defaults.adapter = fakeAdapter;
}
