import api from '../utils/api';

// Newest first. With a userId, only that user's posts.
export const getPosts = (userId) =>
  api.get('/post', { params: userId ? { user_id: userId } : {} }).then((res) => res.data);

export const createPost = (content) => api.post('/post', { content }).then((res) => res.data);

// liked: true to like the post, false to unlike it. The backend uses the logged-in user.
export const setPostLike = ({ postId, liked }) =>
  api
    .patch('/post', { post_id: postId }, { params: { action: liked ? 'like' : 'unlike' } })
    .then((res) => res.data);
