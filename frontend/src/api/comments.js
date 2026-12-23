import api from '../utils/api';

export const getComments = (postId) =>
  api.get('/comment', { params: { post_id: postId } }).then((res) => res.data);

export const createComment = ({ postId, content }) =>
  api.post('/comment', { post_id: postId, content }).then((res) => res.data);
