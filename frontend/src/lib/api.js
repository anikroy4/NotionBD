import axios from 'axios';

function resolveApiBaseUrl() {
  const raw = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
  const isBrowserLocalhost =
    typeof window !== 'undefined' &&
    /^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname);

  if (raw) {
    const pointsToLocalhost = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(raw);
    // Never let a stale localhost env break a deployed production app
    if (pointsToLocalhost && !isBrowserLocalhost) {
      return '/api';
    }
    // Automatically ensure '/api' suffix when user provides a bare backend origin (e.g. https://notionbd.onrender.com)
    if (/^https?:\/\//i.test(raw) && !/\/api$/i.test(raw)) {
      return `${raw}/api`;
    }
    return raw;
  }

  return import.meta.env.PROD || !isBrowserLocalhost ? '/api' : 'http://localhost:5000/api';
}

const API_BASE_URL = resolveApiBaseUrl();
export const TOKEN_STORAGE_KEY = 'notionbd_auth_token';

export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  try {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // Storage access blocked
  }
  return config;
});

export function getApiError(err, fallback = 'Something went wrong') {
  if (err?.response?.data?.message) return err.response.data.message;
  if (!err?.response) {
    return `Cannot reach server (${API_BASE_URL}). Please make sure the backend is awake and reachable.`;
  }
  return err?.message || fallback;
}
