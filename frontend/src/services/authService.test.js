import { describe, it, expect, vi, beforeEach } from 'vitest';

import authService from './authService';
import api, { refreshAccessToken } from './api';

import { STORAGE_KEYS } from '../constants/storageConstants';
import { API_ENDPOINTS } from '../constants/apiConstants';
import { ERROR_MESSAGES } from '../constants/messageConstants.js';

vi.mock('./api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
  },
  refreshAccessToken: vi.fn(),
}));

describe('authService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  describe('register', () => {
    it('sends registration data to the API', async () => {
      const userData = {
        name: 'John',
        email: 'john@example.com',
        password: 'password123',
      };

      const responseData = { id: 1, email: userData.email };

      api.post.mockResolvedValue({
        data: responseData,
      });

      const result = await authService.register(userData);

      expect(api.post).toHaveBeenCalledWith(API_ENDPOINTS.REGISTER, userData);

      expect(result).toEqual(responseData);
    });

    it('propagates API errors', async () => {
      const error = new Error('Registration failed');

      api.post.mockRejectedValue(error);

      await expect(authService.register({ email: 'john@example.com' })).rejects.toThrow(
        'Registration failed',
      );
    });
  });

  describe('login', () => {
    it('stores the access token after successful login', async () => {
      const credentials = {
        email: 'john@example.com',
        password: 'password123',
      };

      api.post.mockResolvedValue({
        data: {
          accessToken: 'test-access-token',
        },
      });

      const result = await authService.login(credentials);

      expect(api.post).toHaveBeenCalledWith(API_ENDPOINTS.LOGIN, credentials);

      expect(localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN)).toBe('test-access-token');

      expect(result.accessToken).toBe('test-access-token');
    });

    it('throws an error when the API does not return an access token', async () => {
      api.post.mockResolvedValue({
        data: {},
      });

      await expect(
        authService.login({
          email: 'john@example.com',
          password: 'password123',
        }),
      ).rejects.toThrow(ERROR_MESSAGES.AUTHENTICATION_FAILED);

      expect(localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN)).toBeNull();
    });

    it('propagates API errors', async () => {
      api.post.mockRejectedValue(new Error('Network error'));

      await expect(
        authService.login({
          email: 'john@example.com',
          password: 'password123',
        }),
      ).rejects.toThrow('Network error');
    });
  });

  describe('refresh', () => {
    it('refreshes the access token', async () => {
      refreshAccessToken.mockResolvedValue('new-access-token');

      const result = await authService.refresh();

      expect(refreshAccessToken).toHaveBeenCalledOnce();

      expect(result).toEqual({
        accessToken: 'new-access-token',
      });
    });

    it('propagates refresh errors', async () => {
      refreshAccessToken.mockRejectedValue(new Error('Refresh failed'));

      await expect(authService.refresh()).rejects.toThrow('Refresh failed');
    });
  });

  describe('getCsrfToken', () => {
    it('retrieves the CSRF token', async () => {
      api.get.mockResolvedValue({
        data: { token: 'csrf-token' },
      });

      const result = await authService.getCsrfToken();

      expect(api.get).toHaveBeenCalledWith(API_ENDPOINTS.CSRF);
      expect(result).toBe('csrf-token');
    });
  });

  describe('getProfile', () => {
    it('retrieves the current user profile', async () => {
      const profile = { id: 1, name: 'John' };

      api.get.mockResolvedValue({ data: profile });

      const result = await authService.getProfile();

      expect(api.get).toHaveBeenCalledWith(API_ENDPOINTS.MY_PROFILE);

      expect(result).toEqual(profile);
    });
  });

  describe('updateProfile', () => {
    it('sends updated profile data to the API', async () => {
      const profileData = { name: 'John Updated' };

      api.put.mockResolvedValue({
        data: profileData,
      });

      const result = await authService.updateProfile(profileData);

      expect(api.put).toHaveBeenCalledWith(API_ENDPOINTS.MY_PROFILE, profileData);

      expect(result).toEqual(profileData);
    });
  });

  describe('logout', () => {
    it('sends a logout request with the CSRF token', async () => {
      localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, 'test-access-token');

      api.get.mockResolvedValue({
        data: { token: 'csrf-token' },
      });

      api.post.mockResolvedValue({ data: {} });

      await authService.logout();

      expect(api.get).toHaveBeenCalledWith(API_ENDPOINTS.CSRF);

      expect(api.post).toHaveBeenCalledWith(
        API_ENDPOINTS.LOGOUT,
        {},
        {
          headers: {
            'X-XSRF-TOKEN': 'csrf-token',
          },
          skipAuthRefresh: true,
          skipAuthToken: true,
        },
      );

      expect(localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN)).toBeNull();
    });

    it('clears the token even if the logout request fails', async () => {
      localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, 'test-access-token');

      api.get.mockRejectedValue(new Error('Backend unavailable'));

      await expect(authService.logout()).rejects.toThrow('Backend unavailable');

      expect(localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN)).toBeNull();
    });
  });

  describe('clearLocalAuthentication', () => {
    it('removes the authentication token', () => {
      localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, 'test-access-token');

      authService.clearLocalAuthentication();

      expect(localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN)).toBeNull();
    });
  });
});
