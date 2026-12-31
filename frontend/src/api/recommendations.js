import api from '../utils/api';
import { toPostPage } from './posts';

// People the logged-in user may want to follow, best first:
// [{ id, username, avatar, created_at, reason }], where reason is e.g. "Followed by alice"
export const getRecommendedUsers = () => api.get('/recommendations/users').then((res) => res.data);

// One page of the "For you" feed, best first. Same arguments and result as getPosts.
export const getRecommendedPosts = ({ cursor } = {}) =>
  api.get('/recommendations/posts', { params: cursor ? { cursor } : {} }).then(toPostPage);
