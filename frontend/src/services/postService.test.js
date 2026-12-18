import { describe, it, expect, vi, beforeEach } from 'vitest';
import api from './api';
import postService from './postService';
import { API_ENDPOINTS } from '../constants/apiConstants';

vi.mock('./api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

describe('postService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('getAllPosts', () => {
    it('fetches all posts', async () => {
      const posts = [
        { id: 1, content: 'First post' },
        { id: 2, content: 'Second post' },
      ];

      api.get.mockResolvedValue({ data: posts });

      const result = await postService.getAllPosts();

      expect(api.get).toHaveBeenCalledWith(API_ENDPOINTS.POSTS);
      expect(result).toEqual(posts);
    });
  });

  describe('getPostById', () => {
    it('fetches a post by ID', async () => {
      const post = { id: 5, content: 'Test post' };

      api.get.mockResolvedValue({ data: post });

      const result = await postService.getPostById(5);

      expect(api.get).toHaveBeenCalledWith(`${API_ENDPOINTS.POSTS}/5`);
      expect(result).toEqual(post);
    });
  });

  describe('getPostsByUser', () => {
    it('fetches posts belonging to a user', async () => {
      const posts = [{ id: 1, content: 'User post' }];

      api.get.mockResolvedValue({ data: posts });

      const result = await postService.getPostsByUser(10);

      expect(api.get).toHaveBeenCalledWith(`${API_ENDPOINTS.POSTS}/user/10`);
      expect(result).toEqual(posts);
    });
  });

  describe('createPost', () => {
    it('creates a post with the supplied content', async () => {
      const content = 'Hello Connectly!';
      const createdPost = { id: 1, content };

      api.post.mockResolvedValue({ data: createdPost });

      const result = await postService.createPost(content);

      expect(api.post).toHaveBeenCalledWith(API_ENDPOINTS.POSTS, { content });
      expect(result).toEqual(createdPost);
    });
  });

  describe('updatePost', () => {
    it('updates an existing post', async () => {
      const content = 'Updated content';
      const updatedPost = { id: 5, content };

      api.put.mockResolvedValue({ data: updatedPost });

      const result = await postService.updatePost(5, content);

      expect(api.put).toHaveBeenCalledWith(`${API_ENDPOINTS.POSTS}/5`, { content });
      expect(result).toEqual(updatedPost);
    });
  });

  describe('deletePost', () => {
    it('deletes a post by ID', async () => {
      api.delete.mockResolvedValue({});

      await postService.deletePost(5);

      expect(api.delete).toHaveBeenCalledWith(`${API_ENDPOINTS.POSTS}/5`);
    });

    it('does not return a response value', async () => {
      api.delete.mockResolvedValue({
        data: { success: true },
      });

      const result = await postService.deletePost(5);

      expect(result).toBeUndefined();
    });
  });

  describe('uploadPostImages', () => {
    it('uploads multiple images using FormData', async () => {
      const files = [
        new File(['image one'], 'image1.png', {
          type: 'image/png',
        }),
        new File(['image two'], 'image2.jpg', {
          type: 'image/jpeg',
        }),
      ];

      const responseData = {
        message: 'Images uploaded successfully',
      };

      api.post.mockResolvedValue({ data: responseData });

      const result = await postService.uploadPostImages(10, files);

      expect(api.post).toHaveBeenCalledTimes(1);

      const [url, formData, config] = api.post.mock.calls[0];

      expect(url).toBe('/posts/10/images');
      expect(formData).toBeInstanceOf(FormData);
      expect(formData.getAll('files')).toHaveLength(2);
      expect(formData.getAll('files')[0]).toBe(files[0]);
      expect(formData.getAll('files')[1]).toBe(files[1]);

      expect(config).toEqual({
        headers: {
          'Content-Type': undefined,
        },
      });

      expect(result).toEqual(responseData);
    });

    it('supports uploading an empty files array', async () => {
      api.post.mockResolvedValue({ data: [] });

      const result = await postService.uploadPostImages(10, []);

      const [, formData] = api.post.mock.calls[0];

      expect(formData).toBeInstanceOf(FormData);
      expect(formData.getAll('files')).toHaveLength(0);
      expect(result).toEqual([]);
    });

    it('returns the API response data', async () => {
      const responseData = [{ id: 1, url: '/image.png' }];

      api.post.mockResolvedValue({ data: responseData });

      const result = await postService.uploadPostImages(10, []);

      expect(result).toEqual(responseData);
    });
  });

  describe('deletePostImage', () => {
    it('deletes a specific image from a post', async () => {
      const responseData = { success: true };

      api.delete.mockResolvedValue({ data: responseData });

      const result = await postService.deletePostImage(10, 25);

      expect(api.delete).toHaveBeenCalledWith(`${API_ENDPOINTS.POSTS}/10/images/25`);

      expect(result).toEqual(responseData);
    });
  });

  describe('error handling', () => {
    it('propagates errors when fetching posts fails', async () => {
      api.get.mockRejectedValue(new Error('Fetch failed'));

      await expect(postService.getAllPosts()).rejects.toThrow('Fetch failed');
    });

    it('propagates errors when creating a post fails', async () => {
      api.post.mockRejectedValue(new Error('Create failed'));

      await expect(postService.createPost('Test post')).rejects.toThrow('Create failed');
    });

    it('propagates errors when updating a post fails', async () => {
      api.put.mockRejectedValue(new Error('Update failed'));

      await expect(postService.updatePost(5, 'Updated content')).rejects.toThrow('Update failed');
    });

    it('propagates errors when deleting a post fails', async () => {
      api.delete.mockRejectedValue(new Error('Delete failed'));

      await expect(postService.deletePost(5)).rejects.toThrow('Delete failed');
    });

    it('propagates errors when uploading images fails', async () => {
      api.post.mockRejectedValue(new Error('Upload failed'));

      await expect(postService.uploadPostImages(10, [])).rejects.toThrow('Upload failed');
    });

    it('propagates errors when deleting a post image fails', async () => {
      api.delete.mockRejectedValue(new Error('Image deletion failed'));

      await expect(postService.deletePostImage(10, 25)).rejects.toThrow('Image deletion failed');
    });
  });
});
