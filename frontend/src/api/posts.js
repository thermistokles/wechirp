import api from '../utils/api';

export const getPosts = () => api.get('/post').then((res) => res.data);

export const createPost = (content) => api.post('/post', { content }).then((res) => res.data);

// liked: true to like the post, false to unlike it
export const setPostLike = ({ postId, userId, liked }) =>
  api
    .patch(
      '/post',
      { post_id: postId, user_id: userId },
      { params: { action: liked ? 'like' : 'unlike' } },
    )
    .then((res) => res.data);
