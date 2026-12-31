import api from '../utils/api';

// Ads are called "promotions" in addresses and file names: ad blockers would block "ads".
// An ad: { id, text, link, media, budget, price, spent, status, review_note, created_at,
// updated_at }. In dollars; budget is text ("10.00"), and price is per 1,000 views.
const URL = '/company/promotions';

export const getPromotions = () => api.get(URL).then((res) => res.data);

// data: { text, link, media: [{ id }], budget }
export const createPromotion = (data) => api.post(URL, data).then((res) => res.data);

// changes: the same fields. The ad is reviewed again, unless only the budget is new.
export const updatePromotion = (id, changes) =>
  api.patch(`${URL}/${id}`, changes).then((res) => res.data);

// action: 'pause' or 'resume'
export const setPromotionRunning = (id, action) =>
  api.patch(`${URL}/${id}`, null, { params: { action } }).then((res) => res.data);

export const deletePromotion = (id) => api.delete(`${URL}/${id}`);
