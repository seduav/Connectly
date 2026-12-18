import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { renderHook, waitFor, act } from '@testing-library/react';

import useComments from './useComments';
import commentService from '../services/commentService';
import { getErrorMessage } from '../utils/errorUtils';

vi.mock('../services/commentService', () => ({
  default: {
    getCommentsByPost: vi.fn(),
    createComment: vi.fn(),
    updateComment: vi.fn(),
    deleteComment: vi.fn(),
  },
}));

vi.mock('../utils/errorUtils', () => ({
  getErrorMessage: vi.fn(),
}));

describe('useComments', () => {
  const mockComments = [
    {
      id: 1,
      content: 'First comment',
      user: { username: 'john' },
    },
    {
      id: 2,
      content: 'Second comment',
      user: { username: 'jane' },
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();

    vi.spyOn(console, 'error').mockImplementation(() => {});

    commentService.getCommentsByPost.mockResolvedValue(mockComments);

    commentService.createComment.mockResolvedValue({
      id: 3,
      content: 'New comment',
    });

    commentService.updateComment.mockResolvedValue({
      id: 1,
      content: 'Updated comment',
    });

    commentService.deleteComment.mockResolvedValue(undefined);

    getErrorMessage.mockReturnValue('Unable to publish your comment.');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // Initial state

  it('initializes with default state', () => {
    const { result } = renderHook(() => useComments(1));

    expect(result.current.comments).toEqual([]);
    expect(result.current.commentsCount).toBe(0);
    expect(result.current.loading).toBe(false);
    expect(result.current.submitting).toBe(false);
    expect(result.current.error).toBe('');
  });

  // Initial comment count

  it('loads the initial comment count', async () => {
    const { result } = renderHook(() => useComments(1));

    await waitFor(() => {
      expect(result.current.commentsCount).toBe(2);
    });

    expect(commentService.getCommentsByPost).toHaveBeenCalledWith(1);
  });

  it('sets initial comment count to zero when response is not an array', async () => {
    commentService.getCommentsByPost.mockResolvedValue(null);

    const { result } = renderHook(() => useComments(1));

    await waitFor(() => {
      expect(commentService.getCommentsByPost).toHaveBeenCalled();
    });

    expect(result.current.commentsCount).toBe(0);
  });

  it('does not expose an error when initial count loading fails', async () => {
    commentService.getCommentsByPost.mockRejectedValue(new Error('Network error'));

    const { result } = renderHook(() => useComments(1));

    await waitFor(() => {
      expect(commentService.getCommentsByPost).toHaveBeenCalled();
    });

    expect(result.current.error).toBe('');
    expect(result.current.commentsCount).toBe(0);
  });

  // Load comments

  it('loads all comments successfully', async () => {
    const { result } = renderHook(() => useComments(1));

    let loadedComments;

    await act(async () => {
      loadedComments = await result.current.loadComments();
    });

    expect(loadedComments).toEqual(mockComments);
    expect(result.current.comments).toEqual(mockComments);
    expect(result.current.commentsCount).toBe(2);
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBe('');
  });

  it('sets loading while fetching comments', async () => {
    let resolveRequest;

    commentService.getCommentsByPost.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveRequest = resolve;
        }),
    );

    const { result } = renderHook(() => useComments(1));

    let request;

    act(() => {
      request = result.current.loadComments();
    });

    expect(result.current.loading).toBe(true);

    await act(async () => {
      resolveRequest(mockComments);
      await request;
    });

    expect(result.current.loading).toBe(false);
  });

  it('returns an empty array when the API response is not an array', async () => {
    commentService.getCommentsByPost.mockResolvedValue(null);

    const { result } = renderHook(() => useComments(1));

    let loadedComments;

    await act(async () => {
      loadedComments = await result.current.loadComments();
    });

    expect(loadedComments).toEqual([]);
    expect(result.current.comments).toEqual([]);
    expect(result.current.commentsCount).toBe(0);
  });

  it('sets an error when loading comments fails', async () => {
    commentService.getCommentsByPost
      .mockRejectedValueOnce(new Error('Network error'))
      .mockRejectedValueOnce(new Error('Network error'));

    const { result } = renderHook(() => useComments(1));

    let loadedComments;

    await act(async () => {
      loadedComments = await result.current.loadComments();
    });

    expect(loadedComments).toBeNull();

    expect(result.current.error).toBe('Unable to load comments. Please try again.');

    expect(result.current.loading).toBe(false);
  });

  // Create comments

  it('creates a comment successfully', async () => {
    const { result } = renderHook(() => useComments(1));

    await waitFor(() => {
      expect(result.current.commentsCount).toBe(2);
    });

    let createdComment;

    await act(async () => {
      createdComment = await result.current.createComment('New comment');
    });

    expect(commentService.createComment).toHaveBeenCalledWith(1, 'New comment');

    expect(createdComment).toEqual({
      id: 3,
      content: 'New comment',
    });

    expect(result.current.comments).toContainEqual(createdComment);
    expect(result.current.commentsCount).toBe(3);
    expect(result.current.submitting).toBe(false);
    expect(result.current.error).toBe('');
  });

  it('trims whitespace before creating a comment', async () => {
    const { result } = renderHook(() => useComments(1));

    await act(async () => {
      await result.current.createComment('  Hello world  ');
    });

    expect(commentService.createComment).toHaveBeenCalledWith(1, 'Hello world');
  });

  it('does not create a comment with empty content', async () => {
    const { result } = renderHook(() => useComments(1));

    let response;

    await act(async () => {
      response = await result.current.createComment('');
    });

    expect(response).toBeNull();

    expect(commentService.createComment).not.toHaveBeenCalled();
  });

  it('does not create a comment containing only whitespace', async () => {
    const { result } = renderHook(() => useComments(1));

    let response;

    await act(async () => {
      response = await result.current.createComment('   ');
    });

    expect(response).toBeNull();

    expect(commentService.createComment).not.toHaveBeenCalled();
  });

  it('sets submitting while creating a comment', async () => {
    let resolveRequest;

    commentService.createComment.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveRequest = resolve;
        }),
    );

    const { result } = renderHook(() => useComments(1));

    let request;

    act(() => {
      request = result.current.createComment('New comment');
    });

    expect(result.current.submitting).toBe(true);

    await act(async () => {
      resolveRequest({
        id: 3,
        content: 'New comment',
      });

      await request;
    });

    expect(result.current.submitting).toBe(false);
  });

  it('prevents duplicate comment submissions', async () => {
    let resolveRequest;

    commentService.createComment.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveRequest = resolve;
        }),
    );

    const { result } = renderHook(() => useComments(1));

    let firstRequest;
    let secondResponse;

    act(() => {
      firstRequest = result.current.createComment('First comment');
    });

    await act(async () => {
      secondResponse = await result.current.createComment('Second comment');
    });

    expect(secondResponse).toBeNull();

    expect(commentService.createComment).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveRequest({
        id: 3,
        content: 'First comment',
      });

      await firstRequest;
    });
  });

  it('sets an error when creating a comment fails', async () => {
    const error = new Error('Server error');

    commentService.createComment.mockRejectedValue(error);

    getErrorMessage.mockReturnValue('Custom error message');

    const { result } = renderHook(() => useComments(1));

    let response;

    await act(async () => {
      response = await result.current.createComment('New comment');
    });

    expect(response).toBeNull();

    expect(getErrorMessage).toHaveBeenCalledWith(error, 'Unable to publish your comment.');

    expect(result.current.error).toBe('Custom error message');
    expect(result.current.submitting).toBe(false);
  });

  // Update comments

  it('updates a comment successfully', async () => {
    const { result } = renderHook(() => useComments(1));

    await act(async () => {
      await result.current.loadComments();
    });

    let updatedComment;

    await act(async () => {
      updatedComment = await result.current.updateComment(1, 'Updated comment');
    });

    expect(commentService.updateComment).toHaveBeenCalledWith(1, 1, 'Updated comment');

    expect(updatedComment).toEqual({
      id: 1,
      content: 'Updated comment',
    });

    expect(result.current.comments[0]).toEqual(updatedComment);

    expect(result.current.comments[1]).toEqual(mockComments[1]);
  });

  it('trims whitespace before updating a comment', async () => {
    const { result } = renderHook(() => useComments(1));

    await act(async () => {
      await result.current.updateComment(1, '  Updated comment  ');
    });

    expect(commentService.updateComment).toHaveBeenCalledWith(1, 1, 'Updated comment');
  });

  it('does not update a comment with empty content', async () => {
    const { result } = renderHook(() => useComments(1));

    let response;

    await act(async () => {
      response = await result.current.updateComment(1, '');
    });

    expect(response).toBeNull();

    expect(commentService.updateComment).not.toHaveBeenCalled();
  });

  it('does not update a comment containing only whitespace', async () => {
    const { result } = renderHook(() => useComments(1));

    let response;

    await act(async () => {
      response = await result.current.updateComment(1, '   ');
    });

    expect(response).toBeNull();

    expect(commentService.updateComment).not.toHaveBeenCalled();
  });

  it('sets an error when updating a comment fails', async () => {
    commentService.updateComment.mockRejectedValue(new Error('Server error'));

    const { result } = renderHook(() => useComments(1));

    let response;

    await act(async () => {
      response = await result.current.updateComment(1, 'Updated comment');
    });

    expect(response).toBeNull();

    expect(result.current.error).toBe('Unable to update comment.');
  });

  // Delete comments

  it('deletes a comment successfully', async () => {
    const { result } = renderHook(() => useComments(1));

    await act(async () => {
      await result.current.loadComments();
    });

    let response;

    await act(async () => {
      response = await result.current.deleteComment(1);
    });

    expect(commentService.deleteComment).toHaveBeenCalledWith(1, 1);

    expect(response).toBe(true);

    expect(result.current.comments).toEqual([mockComments[1]]);

    expect(result.current.commentsCount).toBe(1);
    expect(result.current.error).toBe('');
  });

  it('does not allow the comment count to become negative', async () => {
    commentService.getCommentsByPost.mockResolvedValue([]);

    const { result } = renderHook(() => useComments(1));

    await waitFor(() => {
      expect(result.current.commentsCount).toBe(0);
    });

    await act(async () => {
      await result.current.deleteComment(1);
    });

    expect(result.current.commentsCount).toBe(0);
  });

  it('returns false when deleting a comment fails', async () => {
    commentService.deleteComment.mockRejectedValue(new Error('Server error'));

    const { result } = renderHook(() => useComments(1));

    let response;

    await act(async () => {
      response = await result.current.deleteComment(1);
    });

    expect(response).toBe(false);

    expect(result.current.error).toBe('Unable to delete comment.');
  });

  // Changing post ID

  it('loads comments for a new post when postId changes', async () => {
    const { result, rerender } = renderHook(({ postId }) => useComments(postId), {
      initialProps: {
        postId: 1,
      },
    });

    await waitFor(() => {
      expect(result.current.commentsCount).toBe(2);
    });

    commentService.getCommentsByPost.mockResolvedValue([
      {
        id: 3,
        content: 'Another post comment',
      },
    ]);

    rerender({
      postId: 2,
    });

    await waitFor(() => {
      expect(result.current.commentsCount).toBe(1);
    });

    expect(commentService.getCommentsByPost).toHaveBeenLastCalledWith(2);
  });

  // Unmount behavior

  it('does not update the initial count after unmount', async () => {
    let resolveRequest;

    commentService.getCommentsByPost.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveRequest = resolve;
        }),
    );

    const { unmount } = renderHook(() => useComments(1));

    unmount();

    await act(async () => {
      resolveRequest(mockComments);
    });

    expect(commentService.getCommentsByPost).toHaveBeenCalledWith(1);
  });
});
