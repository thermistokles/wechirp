import api from '../utils/api';

// What new ads cost for each type of company, cheapest first:
// [{ company_type, price, share, updated_at }]. price: dollars per 1,000 views. share: how much of
// what users post about is about it (0 to 1), or null for companies without a topic.
export const getPrices = () => api.get('/company/prices').then((res) => res.data);
