import axios from 'axios';

if (!import.meta.env.VITE_API_URL) throw new Error('Configure VITE_API_URL in FRONTEND/.env.');
export const api = axios.create({ baseURL: import.meta.env.VITE_API_URL, timeout: 20000 });
api.interceptors.request.use(config => {
  const token = localStorage.getItem('sweety_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
export function errorMessage(error) {
  return error.response?.data?.error || (error.request ? 'Unable to reach Sweety. Please try again.' : error.message);
}
