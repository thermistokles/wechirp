// Shared Axios instance: every API call in the app goes through it.
import axios from 'axios';
import { tokenStorage } from '../auth/tokenStorage';

const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

const api = axios.create({ baseURL, withCredentials: true });

// Send the access token if there is one
api.interceptors.request.use((config) => {
  const accessToken = tokenStorage.getAccess();
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

// Called when the session can't be refreshed. AuthProvider sets it to log the user out.
let onSessionExpired = () => {};
export const setSessionExpiredHandler = (handler) => {
  onSessionExpired = handler;
};

// Requests that must not trigger a token refresh
const AUTH_URLS = ['/token/', '/register/', '/company/register/', '/password-reset/'];

// Several requests can fail with 401 at once: they all wait for the same refresh
let refreshPromise = null;

const refreshAccessToken = async () => {
  const refresh = tokenStorage.getRefresh();
  if (!refresh) throw new Error('No refresh token');
  // Plain axios, so this request skips the interceptors of `api`
  const { data } = await axios.post(`${baseURL}/token/refresh/`, { refresh });
  tokenStorage.setTokens(data);
  return data.access;
};

// On 401, refresh the access token once and retry the request
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const request = error.config;
    const isAuthRequest = AUTH_URLS.some((url) => request?.url?.startsWith(url));

    if (error.response?.status !== 401 || !request || request._retried || isAuthRequest) {
      return Promise.reject(error);
    }
    request._retried = true;

    try {
      refreshPromise ??= refreshAccessToken().finally(() => {
        refreshPromise = null;
      });
      const accessToken = await refreshPromise;
      request.headers.Authorization = `Bearer ${accessToken}`;
      return api(request);
    } catch {
      tokenStorage.clear();
      onSessionExpired();
      return Promise.reject(error);
    }
  },
);

export default api;
