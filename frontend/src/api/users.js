import api from '../utils/api';

export const getUsers = () => api.get('/users').then((res) => res.data);

// One user's profile: { id, username, bio, avatar, created_at, followers_count, following_count }
export const getUser = (userId) => api.get(`/user/${userId}/`).then((res) => res.data);

// follow: true to follow the user, false to unfollow
export const setFollow = ({ userId, follow }) =>
  api
    .patch(
      '/users',
      { followee_id: userId },
      { params: { action: follow ? 'follow' : 'unfollow' } },
    )
    .then((res) => res.data);
