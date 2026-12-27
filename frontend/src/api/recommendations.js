import api from '../utils/api';

// People the logged-in user may want to follow, best first:
// [{ id, username, avatar, created_at, reason }], where reason is e.g. "Followed by alice"
export const getRecommendedUsers = () => api.get('/recommendations/users').then((res) => res.data);
