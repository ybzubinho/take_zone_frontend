import axios from "axios";

 
const apiKey = import.meta.env.VITE_API_KEY; 
const apiHost = import.meta.env.VITE_API_KEY_HOST;
 
const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 10000,
  headers: {
    "Content-Type": "application/json",
  },
});login
 
api.interceptors.request.use(
  (config) => {
    config.headers = {
      ...config.headers,
      "x-rapidapi-key": apiKey,
      "x-rapidapi-host": apiHost, 
    };

    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
 
    return config;
  },
  (error) => Promise.reject(error)
);
 
api.interceptors.response.use(
  (response) => response.data,
  (error) => Promise.reject(error.response?.data || error.message)
);
 
export default api;