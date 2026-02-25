// api.js
import axios from 'axios';

const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add a request interceptor
axiosInstance.interceptors.request.use(config => {
  if (typeof window !== 'undefined') { // Check if in browser
    const token = localStorage.getItem('token');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`; // Set token if available
    }
    
    // Only set Content-Type to application/json if data is not FormData
    if (
      config.data &&
      typeof window.FormData !== 'undefined' &&
      config.data instanceof window.FormData
    ) {
      // Let axios set the correct Content-Type for FormData
      delete config.headers['Content-Type'];
    } else {
      config.headers['Content-Type'] = 'application/json';
    }
  }
  return config;
}, error => {
  return Promise.reject(error);
});

// Add a response interceptor
axiosInstance.interceptors.response.use(
  (response) => response.data,
  (error) => {
    // Handle authentication errors
    if (error.response?.status === 401) {
      // Clear localStorage
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      
      // Trigger auth context update by dispatching a custom event
      window.dispatchEvent(new CustomEvent('auth:tokenExpired'));
      
      // Show toast
      if (window.showToast) {
        window.showToast('Please sign in to continue', 'warning', 4000);
      }
    }
    return Promise.reject(error.response?.data || error.message);
  }
);

export default axiosInstance;
