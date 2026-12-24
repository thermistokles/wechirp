import api from '../utils/api';

// Returns { access, refresh, user }
export const login = (credentials) => api.post('/token/', credentials).then((res) => res.data);

export const register = (data) => api.post('/register/', data).then((res) => res.data);

// Emails a reset link if an account has this email. The answer is the same either way.
export const requestPasswordReset = (email) =>
  api.post('/password-reset/', { email }).then((res) => res.data);

// uid and token come from the reset link
export const confirmPasswordReset = ({ uid, token, password }) =>
  api
    .post('/password-reset/confirm/', { uid, token, new_password: password })
    .then((res) => res.data);
