import api from '../utils/api';

// The `cursor` query parameter of the backend's next-page link, or null on the last page
const cursorFrom = (url) => (url ? new URL(url).searchParams.get('cursor') : null);

// Turns a page from the backend into { posts, nextCursor }; nextCursor is null after the last page
export const toPostPage = ({ data }) => ({
  posts: data.results,
  nextCursor: cursorFrom(data.next),
});

// One page of posts, newest first. With a userId, only that user's posts. With
// feed: 'following', those of the users the current user follows, and their own.
// cursor: from the previous page's nextCursor; leave it out for the first page.
export const getPosts = ({ userId, feed, cursor } = {}) =>
  api
    .get('/post', {
      params: {
        ...(userId ? { user_id: userId } : {}),
        ...(feed ? { feed } : {}),
        ...(cursor ? { cursor } : {}),
      },
    })
    .then(toPostPage);

// media: uploaded photos or a video, [{ id }] (see api/media.js)
export const createPost = ({ content, media }) =>
  api.post('/post', { content, media }).then((res) => res.data);

// liked: true to like the post, false to unlike it. The backend uses the logged-in user.
export const setPostLike = ({ postId, liked }) =>
  api
    .patch('/post', { post_id: postId }, { params: { action: liked ? 'like' : 'unlike' } })
    .then((res) => res.data);
