import api from '../utils/api';

// The `cursor` query parameter of the backend's next-page link, or null on the last page
const cursorFrom = (url) => (url ? new URL(url).searchParams.get('cursor') : null);

// One page of posts, newest first. With a userId, only that user's posts.
// cursor: from the previous page's nextCursor; leave it out for the first page.
// Returns { posts, nextCursor }; nextCursor is null after the last page.
export const getPosts = ({ userId, cursor } = {}) =>
  api
    .get('/post', {
      params: {
        ...(userId ? { user_id: userId } : {}),
        ...(cursor ? { cursor } : {}),
      },
    })
    .then((res) => ({ posts: res.data.results, nextCursor: cursorFrom(res.data.next) }));

// media: uploaded photos or a video, [{ id }] (see api/media.js)
export const createPost = ({ content, media }) =>
  api.post('/post', { content, media }).then((res) => res.data);

// liked: true to like the post, false to unlike it. The backend uses the logged-in user.
export const setPostLike = ({ postId, liked }) =>
  api
    .patch('/post', { post_id: postId }, { params: { action: liked ? 'like' : 'unlike' } })
    .then((res) => res.data);
