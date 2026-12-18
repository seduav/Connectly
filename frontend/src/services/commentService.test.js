import { describe, it, expect, vi, beforeEach } from 'vitest';
import api from './api';
import commentService from './commentService';

vi.mock('./api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

describe('commentService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('createComment', () => {
    it('creates a comment on a post', async () => {
      const postId = 10;
      const content = 'This is a test comment';
      const responseData = {
        id: 1,
        postId,
        content,
      };

      api.post.mockResolvedValue({ data: responseData });

      const result = await commentService.createComment(postId, content);

      expect(api.post).toHaveBeenCalledWith(`/posts/${postId}/comments`, { content });
      expect(result).toEqual(responseData);
    });

    it('propagates errors when creating a comment fails', async () => {
      api.post.mockRejectedValue(new Error('Create comment failed'));

      await expect(commentService.createComment(10, 'Test comment')).rejects.toThrow(
        'Create comment failed',
      );
    });
  });

  describe('getCommentsByPost', () => {
    it('fetches all comments belonging to a post', async () => {
      const postId = 10;
      const comments = [
        { id: 1, content: 'First comment' },
        { id: 2, content: 'Second comment' },
      ];

      api.get.mockResolvedValue({ data: comments });

      const result = await commentService.getCommentsByPost(postId);

      expect(api.get).toHaveBeenCalledWith(`/posts/${postId}/comments`);
      expect(result).toEqual(comments);
    });

    it('returns an empty array when there are no comments', async () => {
      api.get.mockResolvedValue({ data: [] });

      const result = await commentService.getCommentsByPost(10);

      expect(result).toEqual([]);
    });

    it('propagates errors when fetching comments fails', async () => {
      api.get.mockRejectedValue(new Error('Fetch comments failed'));

      await expect(commentService.getCommentsByPost(10)).rejects.toThrow('Fetch comments failed');
    });
  });

  describe('getCommentById', () => {
    it('fetches a specific comment within a post', async () => {
      const postId = 10;
      const commentId = 5;
      const comment = {
        id: commentId,
        postId,
        content: 'Test comment',
      };

      api.get.mockResolvedValue({ data: comment });

      const result = await commentService.getCommentById(postId, commentId);

      expect(api.get).toHaveBeenCalledWith(`/posts/${postId}/comments/${commentId}`);
      expect(result).toEqual(comment);
    });

    it('propagates errors when fetching a specific comment fails', async () => {
      api.get.mockRejectedValue(new Error('Comment not found'));

      await expect(commentService.getCommentById(10, 5)).rejects.toThrow('Comment not found');
    });
  });

  describe('updateComment', () => {
    it('updates an existing comment', async () => {
      const postId = 10;
      const commentId = 5;
      const content = 'Updated comment';
      const updatedComment = {
        id: commentId,
        postId,
        content,
      };

      api.put.mockResolvedValue({ data: updatedComment });

      const result = await commentService.updateComment(postId, commentId, content);

      expect(api.put).toHaveBeenCalledWith(`/posts/${postId}/comments/${commentId}`, { content });
      expect(result).toEqual(updatedComment);
    });

    it('propagates errors when updating a comment fails', async () => {
      api.put.mockRejectedValue(new Error('Update comment failed'));

      await expect(commentService.updateComment(10, 5, 'Updated comment')).rejects.toThrow(
        'Update comment failed',
      );
    });
  });

  describe('deleteComment', () => {
    it('deletes a comment from a post', async () => {
      const postId = 10;
      const commentId = 5;

      api.delete.mockResolvedValue({});

      await commentService.deleteComment(postId, commentId);

      expect(api.delete).toHaveBeenCalledWith(`/posts/${postId}/comments/${commentId}`);
    });

    it('returns undefined after successful deletion', async () => {
      api.delete.mockResolvedValue({
        data: { success: true },
      });

      const result = await commentService.deleteComment(10, 5);

      expect(result).toBeUndefined();
    });

    it('propagates errors when deleting a comment fails', async () => {
      api.delete.mockRejectedValue(new Error('Delete comment failed'));

      await expect(commentService.deleteComment(10, 5)).rejects.toThrow('Delete comment failed');
    });
  });
});
