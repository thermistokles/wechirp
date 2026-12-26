import api from '../utils/api';

// The logged-in user's own account: { id, username, email, bio, avatar, created_at }
export const getCurrentUser = () => api.get('/user/me/').then((res) => res.data);

// changes: { email?, bio? }
export const updateCurrentUser = (changes) =>
  api.patch('/user/me/', changes).then((res) => res.data);

export const changePassword = ({ currentPassword, newPassword }) =>
  api
    .post('/password/change/', { current_password: currentPassword, new_password: newPassword })
    .then((res) => res.data);
