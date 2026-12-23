import api from '../utils/api';

// Returns { access, refresh, user }
export const login = (credentials) => api.post('/token/', credentials).then((res) => res.data);

export const register = (data) => api.post('/register/', data).then((res) => res.data);
