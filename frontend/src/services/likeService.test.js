import { describe, it, expect, vi, beforeEach } from 'vitest';
import api from './api';
import likeService from './likeService';

vi.mock('./api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

describe('likeService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('toggleLike', () => {
    it('sends a request to toggle a post like', async () => {
      const postId = 10;
      const responseData = { liked: true };

      api.post.mockResolvedValue({ data: responseData });

      const result = await likeService.toggleLike(postId);

      expect(api.post).toHaveBeenCalledWith(`/posts/${postId}/likes`);
      expect(result).toEqual(responseData);
    });

    it('returns the response when a like is removed', async () => {
      const responseData = { liked: false };

      api.post.mockResolvedValue({ data: responseData });

      const result = await likeService.toggleLike(10);

      expect(result).toEqual(responseData);
    });

    it('propagates errors when toggling a like fails', async () => {
      api.post.mockRejectedValue(new Error('Toggle like failed'));

      await expect(likeService.toggleLike(10)).rejects.toThrow('Toggle like failed');
    });
  });

  describe('getLikesCount', () => {
    it('fetches the number of likes for a post', async () => {
      const postId = 10;
      const responseData = 25;

      api.get.mockResolvedValue({ data: responseData });

      const result = await likeService.getLikesCount(postId);

      expect(api.get).toHaveBeenCalledWith(`/posts/${postId}/likes/count`);
      expect(result).toBe(25);
    });

    it('returns zero when a post has no likes', async () => {
      api.get.mockResolvedValue({ data: 0 });

      const result = await likeService.getLikesCount(10);

      expect(result).toBe(0);
    });

    it('propagates errors when fetching the likes count fails', async () => {
      api.get.mockRejectedValue(new Error('Likes count failed'));

      await expect(likeService.getLikesCount(10)).rejects.toThrow('Likes count failed');
    });
  });

  describe('hasUserLikedPost', () => {
    it('checks whether the current user liked a post', async () => {
      const postId = 10;

      api.get.mockResolvedValue({ data: true });

      const result = await likeService.hasUserLikedPost(postId);

      expect(api.get).toHaveBeenCalledWith(`/posts/${postId}/likes/me`);
      expect(result).toBe(true);
    });

    it('returns false when the user has not liked the post', async () => {
      api.get.mockResolvedValue({ data: false });

      const result = await likeService.hasUserLikedPost(10);

      expect(result).toBe(false);
    });

    it('propagates errors when checking like status fails', async () => {
      api.get.mockRejectedValue(new Error('Like status failed'));

      await expect(likeService.hasUserLikedPost(10)).rejects.toThrow('Like status failed');
    });
  });
});
