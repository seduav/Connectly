import axios from 'axios';

import { API_CONFIG, API_ENDPOINTS } from '../constants/apiConstants';
import { STORAGE_KEYS } from '../constants/storageConstants';

const api = axios.create({
  baseURL: API_CONFIG.BASE_URL,
  timeout: API_CONFIG.TIMEOUT,
  withCredentials: true,
  headers: API_CONFIG.HEADERS,
});

let refreshPromise = null;
let authSessionVersion = 0;

export function invalidateAuthSession() {
  authSessionVersion += 1;
}

// Attach access token to outgoing requests.
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);

    config.headers = config.headers || {};

    if (token && !config.skipAuthToken) {
      config.headers.Authorization = `Bearer ${token}`;
      config._hadAuthToken = true;
    }

    return config;
  },
  (error) => Promise.reject(error),
);

// Shared refresh operation.
export async function refreshAccessToken() {
  if (!refreshPromise) {
    const sessionVersion = authSessionVersion;

    refreshPromise = (async () => {
      const csrfResponse = await api.get(API_ENDPOINTS.CSRF, {
        skipAuthRefresh: true,
        skipAuthToken: true,
      });

      const response = await api.post(
        API_ENDPOINTS.REFRESH,
        {},
        {
          headers: {
            'X-XSRF-TOKEN': csrfResponse.data.token,
          },
          skipAuthRefresh: true,
          skipAuthToken: true,
        },
      );

      if (sessionVersion !== authSessionVersion) {
        throw new Error('Authentication session changed during refresh');
      }

      const { accessToken } = response.data;

      if (!accessToken) {
        throw new Error('Unable to refresh authentication');
      }

      localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, accessToken);

      return accessToken;
    })().finally(() => {
      refreshPromise = null;
    });
  }

  return refreshPromise;
}

// Centralized response error handling.
api.interceptors.response.use(
  (response) => response,

  async (error) => {
    const originalRequest = error.config;

    if (!error.response || !originalRequest) {
      return Promise.reject(error);
    }

    if (error.response.status !== 401) {
      return Promise.reject(error);
    }

    if (
      originalRequest.skipAuthRefresh ||
      originalRequest._retry ||
      !originalRequest._hadAuthToken
    ) {
      return Promise.reject(error);
    }

    const excludedEndpoints = [
      API_ENDPOINTS.LOGIN,
      API_ENDPOINTS.REGISTER,
      API_ENDPOINTS.REFRESH,
      API_ENDPOINTS.CSRF,
    ];

    if (excludedEndpoints.some((endpoint) => originalRequest.url?.endsWith(endpoint))) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      const requestSessionVersion = authSessionVersion;

      const newAccessToken = await refreshAccessToken();

      if (requestSessionVersion !== authSessionVersion) {
        throw new Error('Authentication session changed');
      }

      originalRequest.headers = originalRequest.headers || {};

      originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;

      return api(originalRequest);
    } catch (refreshError) {
      return Promise.reject(refreshError);
    }
  },
);

export default api;
