import api from './api';

import { API_ENDPOINTS } from '../constants/apiConstants';

import { normalizeUser, normalizeUsers } from '../utils/userNormalizer';

const userService = {
  async getMyProfile() {
    const response = await api.get(API_ENDPOINTS.MY_PROFILE);
    return response.data;
  },

  async updateMyProfile(profileData) {
    const response = await api.put(API_ENDPOINTS.MY_PROFILE, profileData);

    return response.data;
  },

  async getSuggestions() {
    const response = await api.get(API_ENDPOINTS.USER_SUGGESTIONS);

    return normalizeUsers(response.data);
  },

  async getPublicProfile(userId) {
    const response = await api.get(`/users/${userId}/public-profile`);

    return normalizeUser(response.data);
  },

  async getUser(userId) {
    const response = await api.get(`/users/${userId}`);

    return normalizeUser(response.data);
  },

  async uploadProfilePicture(file) {
    if (!file) {
      throw new Error('Please select an image.');
    }

    const formData = new FormData();
    formData.append('file', file);

    const response = await api.post('/users/me/profile/picture', formData, {
      headers: {
        'Content-Type': undefined,
      },
    });

    return response.data;
  },

  async deleteProfilePicture() {
    const response = await api.delete('/users/me/profile/picture');

    return response.data;
  },
};

export default userService;
