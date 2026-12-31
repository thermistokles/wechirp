import api from '../utils/api';

// How the advertiser's ads do. days: 7 or 30. promotionId: only one ad per day, or null for all.
// { days: [{ day, views, clicks, likes, spent }],
//   promotions: [{ id, views, clicks, likes, spent }] }, spent in dollars
export const getResults = ({ days, promotionId }) =>
  api
    .get('/company/results', {
      params: { days, ...(promotionId ? { promotion: promotionId } : {}) },
    })
    .then((res) => res.data);
