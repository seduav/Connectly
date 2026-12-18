import { describe, it, expect, vi, beforeEach } from 'vitest';
import api from './api';
import userService from './userService';
import { API_ENDPOINTS } from '../constants/apiConstants';
import { normalizeUser, normalizeUsers } from '../utils/userNormalizer';

vi.mock('./api', () => ({
  default: {
    get: vi.fn(),
    put: vi.fn(),
    post: vi.fn(),
    delete: vi.fn(),
  },
}));

vi.mock('../utils/userNormalizer', () => ({
  normalizeUser: vi.fn((user) => (user ? { ...user, normalized: true } : null)),
  normalizeUsers: vi.fn((users) =>
    Array.isArray(users) ? users.map((user) => ({ ...user, normalized: true })) : [],
  ),
}));

describe('userService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getMyProfile', () => {
    it('fetches the current user profile', async () => {
      const profile = { id: 1, username: 'john' };
      api.get.mockResolvedValue({ data: profile });

      const result = await userService.getMyProfile();

      expect(api.get).toHaveBeenCalledWith(API_ENDPOINTS.MY_PROFILE);
      expect(result).toEqual(profile);
    });
  });

  describe('updateMyProfile', () => {
    it('updates the current user profile', async () => {
      const profileData = {
        firstName: 'John',
        lastName: 'Doe',
        bio: 'Developer',
      };

      const updatedProfile = { id: 1, ...profileData };

      api.put.mockResolvedValue({ data: updatedProfile });

      const result = await userService.updateMyProfile(profileData);

      expect(api.put).toHaveBeenCalledWith(API_ENDPOINTS.MY_PROFILE, profileData);
      expect(result).toEqual(updatedProfile);
    });
  });

  describe('getSuggestions', () => {
    it('fetches and normalizes user suggestions', async () => {
      const suggestions = [
        { id: 1, username: 'john' },
        { id: 2, username: 'jane' },
      ];

      api.get.mockResolvedValue({ data: suggestions });

      const result = await userService.getSuggestions();

      expect(api.get).toHaveBeenCalledWith(API_ENDPOINTS.USER_SUGGESTIONS);
      expect(normalizeUsers).toHaveBeenCalledWith(suggestions);
      expect(result).toEqual([
        { id: 1, username: 'john', normalized: true },
        { id: 2, username: 'jane', normalized: true },
      ]);
    });

    it('returns an empty array when the response is empty', async () => {
      api.get.mockResolvedValue({ data: [] });

      const result = await userService.getSuggestions();

      expect(result).toEqual([]);
    });
  });

  describe('getPublicProfile', () => {
    it('fetches and normalizes a public user profile', async () => {
      const profile = { id: 5, username: 'alex' };

      api.get.mockResolvedValue({ data: profile });

      const result = await userService.getPublicProfile(5);

      expect(api.get).toHaveBeenCalledWith('/users/5/public-profile');
      expect(normalizeUser).toHaveBeenCalledWith(profile);
      expect(result).toEqual({ ...profile, normalized: true });
    });
  });

  describe('getUser', () => {
    it('fetches and normalizes a user by ID', async () => {
      const user = { id: 10, username: 'sarah' };

      api.get.mockResolvedValue({ data: user });

      const result = await userService.getUser(10);

      expect(api.get).toHaveBeenCalledWith('/users/10');
      expect(normalizeUser).toHaveBeenCalledWith(user);
      expect(result).toEqual({ ...user, normalized: true });
    });
  });

  describe('uploadProfilePicture', () => {
    it('throws an error when no file is provided', async () => {
      await expect(userService.uploadProfilePicture(null)).rejects.toThrow(
        'Please select an image.',
      );

      expect(api.post).not.toHaveBeenCalled();
    });

    it('uploads a profile picture using FormData', async () => {
      const file = new File(['image content'], 'profile.png', {
        type: 'image/png',
      });

      const responseData = {
        message: 'Profile picture uploaded successfully',
      };

      api.post.mockResolvedValue({ data: responseData });

      const result = await userService.uploadProfilePicture(file);

      expect(api.post).toHaveBeenCalledTimes(1);

      const [url, formData, config] = api.post.mock.calls[0];

      expect(url).toBe('/users/me/profile/picture');
      expect(formData).toBeInstanceOf(FormData);
      expect(formData.get('file')).toBe(file);
      expect(config).toEqual({
        headers: {
          'Content-Type': undefined,
        },
      });

      expect(result).toEqual(responseData);
    });

    it('returns the API response data after uploading', async () => {
      const file = new File(['image'], 'avatar.jpg', {
        type: 'image/jpeg',
      });

      const responseData = { success: true };

      api.post.mockResolvedValue({ data: responseData });

      await expect(userService.uploadProfilePicture(file)).resolves.toEqual(responseData);
    });
  });

  describe('deleteProfilePicture', () => {
    it('deletes the current user profile picture', async () => {
      const responseData = {
        message: 'Profile picture deleted successfully',
      };

      api.delete.mockResolvedValue({ data: responseData });

      const result = await userService.deleteProfilePicture();

      expect(api.delete).toHaveBeenCalledWith('/users/me/profile/picture');
      expect(result).toEqual(responseData);
    });
  });

  describe('error handling', () => {
    it('propagates errors when fetching the current profile fails', async () => {
      const error = new Error('Network error');
      api.get.mockRejectedValue(error);

      await expect(userService.getMyProfile()).rejects.toThrow('Network error');
    });

    it('propagates errors when updating the profile fails', async () => {
      const error = new Error('Update failed');
      api.put.mockRejectedValue(error);

      await expect(userService.updateMyProfile({ firstName: 'John' })).rejects.toThrow(
        'Update failed',
      );
    });

    it('propagates errors when uploading a profile picture fails', async () => {
      const error = new Error('Upload failed');
      const file = new File(['image'], 'profile.png', {
        type: 'image/png',
      });

      api.post.mockRejectedValue(error);

      await expect(userService.uploadProfilePicture(file)).rejects.toThrow('Upload failed');
    });

    it('propagates errors when deleting a profile picture fails', async () => {
      const error = new Error('Delete failed');
      api.delete.mockRejectedValue(error);

      await expect(userService.deleteProfilePicture()).rejects.toThrow('Delete failed');
    });
  });
});
