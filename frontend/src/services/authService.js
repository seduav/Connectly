import api from './api';

import { STORAGE_KEYS } from '../constants/storageConstants';
import { API_ENDPOINTS } from '../constants/apiConstants';
import { ERROR_MESSAGES } from '../constants/messageConstants.js';

import { normalizeUser } from '../utils/userNormalizer';
import { refreshAccessToken } from './api';

const authService = {
  async register(userData) {
    const response = await api.post(API_ENDPOINTS.REGISTER, userData);

    return response.data;
  },

  async login(credentials) {
    const response = await api.post(API_ENDPOINTS.LOGIN, credentials);

    const { accessToken } = response.data;

    if (!accessToken) {
      throw new Error(ERROR_MESSAGES.AUTHENTICATION_FAILED);
    }

    localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, accessToken);

    return response.data;
  },

  async getCsrfToken() {
    const response = await api.get(API_ENDPOINTS.CSRF);

    return response.data.token;
  },

  async refresh() {
    const accessToken = await refreshAccessToken();

    return { accessToken };
  },

  async getCurrentUser() {
    const response = await api.get(API_ENDPOINTS.CURRENT_USER);

    return normalizeUser(response.data);
  },

  async getProfile() {
    const response = await api.get(API_ENDPOINTS.MY_PROFILE);

    return response.data;
  },

  async updateProfile(profileData) {
    const response = await api.put(API_ENDPOINTS.MY_PROFILE, profileData);

    return response.data;
  },

  async logout() {
    try {
      const csrfToken = await this.getCsrfToken();

      await api.post(
        API_ENDPOINTS.LOGOUT,
        {},
        {
          headers: {
            'X-XSRF-TOKEN': csrfToken,
          },
          skipAuthRefresh: true,
          skipAuthToken: true,
        },
      );
    } finally {
      localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
    }
  },

  clearLocalAuthentication() {
    localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
  },
};

export default authService;
