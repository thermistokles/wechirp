import api from '../utils/api';

// The ads that members see between the posts (api/promotions.js has the advertiser's own):
// [{ id, company_name, avatar, text, link, media, like_count, liked, token }]
export const getFeedPromotions = () => api.get('/promotions').then((res) => res.data);

const act = (id, action, data) => api.patch(`/promotions/${id}`, data, { params: { action } });

export const setPromotionLike = ({ id, liked }) => act(id, liked ? 'like' : 'unlike');

// The token shows that the server gave this ad to this user
export const reportSeen = ({ id, token }) => act(id, 'seen', { token });
export const reportOpened = ({ id, token }) => act(id, 'opened', { token });
