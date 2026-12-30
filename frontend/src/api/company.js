import api from '../utils/api';

// The addresses don't say "ads" or "advertiser": ad blockers would block the requests

// data: { username, email, password, company_name, company_type }
export const registerCompany = (data) =>
  api.post('/company/register/', data).then((res) => res.data);

// The logged-in advertiser's company: { id, name, company_type, created_at }
export const getCompany = () => api.get('/company/').then((res) => res.data);

// changes: { name?, company_type? }
export const updateCompany = (changes) => api.patch('/company/', changes).then((res) => res.data);
