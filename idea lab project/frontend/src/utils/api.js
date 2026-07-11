import axios from 'axios';

const api = axios.create({
  baseURL: 'https://idea-lab-backend-wp0s.onrender.com/api', // <-- /api add chesav ante, prathi request ki adi automatically kalustundi
  headers: { 'Content-Type': 'application/json' }
});
// Attach JWT token to every request
api.interceptors.request.use(config => {
  const token = localStorage.getItem('iotlab_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle 401 globally
api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('iotlab_token');
      localStorage.removeItem('iotlab_user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export default api;
