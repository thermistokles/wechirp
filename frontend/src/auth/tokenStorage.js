// The only place that reads or writes the session in the browser.
// "Remember me" sessions go in localStorage and survive closing the browser;
// other sessions go in sessionStorage and end with it.

const ACCESS_KEY = 'access_token';
const REFRESH_KEY = 'refresh_token';
const USER_KEY = 'user';
const KEYS = [ACCESS_KEY, REFRESH_KEY, USER_KEY];

const read = (key) => localStorage.getItem(key) ?? sessionStorage.getItem(key);

// The storage holding the current session
const currentStore = () =>
  localStorage.getItem(ACCESS_KEY) !== null ? localStorage : sessionStorage;

const clear = () => {
  for (const store of [localStorage, sessionStorage]) {
    KEYS.forEach((key) => store.removeItem(key));
  }
};

export const tokenStorage = {
  getAccess: () => read(ACCESS_KEY),
  getRefresh: () => read(REFRESH_KEY),

  getUser() {
    try {
      return JSON.parse(read(USER_KEY));
    } catch {
      return null;
    }
  },

  setSession({ access, refresh, user }, { remember = true } = {}) {
    clear();
    const store = remember ? localStorage : sessionStorage;
    store.setItem(ACCESS_KEY, access);
    store.setItem(REFRESH_KEY, refresh);
    store.setItem(USER_KEY, JSON.stringify(user));
  },

  // After the user changes their account details, e.g. their email
  setUser(user) {
    currentStore().setItem(USER_KEY, JSON.stringify(user));
  },

  // After a token refresh. The backend rotates refresh tokens, so store the new one if sent.
  setTokens({ access, refresh }) {
    const store = currentStore();
    store.setItem(ACCESS_KEY, access);
    if (refresh) store.setItem(REFRESH_KEY, refresh);
  },

  clear,
};
