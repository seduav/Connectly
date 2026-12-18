import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { renderHook, waitFor, act } from '@testing-library/react';

import usePosts from './usePosts';
import postService from '../services/postService';
import { getErrorMessage } from '../utils/errorUtils';

vi.mock('../services/postService', () => ({
  default: {
    getAllPosts: vi.fn(),
  },
}));

vi.mock('../utils/errorUtils', () => ({
  getErrorMessage: vi.fn(),
}));

describe('usePosts', () => {
  const mockPosts = [
    {
      id: 1,
      content: 'First post',
      user: { username: 'john' },
    },
    {
      id: 2,
      content: 'Second post',
      user: { username: 'jane' },
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();

    postService.getAllPosts.mockResolvedValue(mockPosts);

    getErrorMessage.mockReturnValue('Unable to load posts. Please try again.');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // Initial state

  it('initializes with default state', () => {
    const { result } = renderHook(() => usePosts());

    expect(result.current.posts).toEqual([]);
    expect(result.current.loading).toBe(true);
    expect(result.current.error).toBe('');
    expect(result.current.fetchPosts).toBeInstanceOf(Function);
  });

  // Initial loading

  it('loads posts when the hook mounts', async () => {
    const { result } = renderHook(() => usePosts());

    await waitFor(() => {
      expect(result.current.posts).toEqual(mockPosts);
    });

    expect(postService.getAllPosts).toHaveBeenCalledTimes(1);
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBe('');
  });

  it('sets loading to false after posts finish loading', async () => {
    const { result } = renderHook(() => usePosts());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });
  });

  it('returns an empty array when the API response is not an array', async () => {
    postService.getAllPosts.mockResolvedValue(null);

    const { result } = renderHook(() => usePosts());

    await waitFor(() => {
      expect(postService.getAllPosts).toHaveBeenCalled();
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.posts).toEqual([]);
    expect(result.current.error).toBe('');
  });

  it('returns an empty array when the API response is an object', async () => {
    postService.getAllPosts.mockResolvedValue({
      posts: mockPosts,
    });

    const { result } = renderHook(() => usePosts());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.posts).toEqual([]);
  });

  // Initial loading errors

  it('sets an error when initial post loading fails', async () => {
    const error = new Error('Network error');

    postService.getAllPosts.mockRejectedValue(error);

    const { result } = renderHook(() => usePosts());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(getErrorMessage).toHaveBeenCalledWith(error, 'Unable to load posts. Please try again.');

    expect(result.current.error).toBe('Unable to load posts. Please try again.');

    expect(result.current.posts).toEqual([]);
  });

  // Refresh posts

  it('fetches posts when fetchPosts is called', async () => {
    const { result } = renderHook(() => usePosts());

    await waitFor(() => {
      expect(result.current.posts).toEqual(mockPosts);
    });

    const refreshedPosts = [
      {
        id: 3,
        content: 'Refreshed post',
      },
    ];

    postService.getAllPosts.mockResolvedValue(refreshedPosts);

    await act(async () => {
      await result.current.fetchPosts();
    });

    expect(result.current.posts).toEqual(refreshedPosts);
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBe('');

    expect(postService.getAllPosts).toHaveBeenCalledTimes(2);
  });

  it('sets loading while refreshing posts', async () => {
    let resolveRequest;

    const { result } = renderHook(() => usePosts());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    postService.getAllPosts.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveRequest = resolve;
        }),
    );

    let request;

    act(() => {
      request = result.current.fetchPosts();
    });

    expect(result.current.loading).toBe(true);

    await act(async () => {
      resolveRequest(mockPosts);
      await request;
    });

    expect(result.current.loading).toBe(false);
    expect(result.current.posts).toEqual(mockPosts);
  });

  it('clears previous errors when refreshing posts', async () => {
    postService.getAllPosts.mockRejectedValueOnce(new Error('Initial error'));

    const { result } = renderHook(() => usePosts());

    await waitFor(() => {
      expect(result.current.error).not.toBe('');
    });

    postService.getAllPosts.mockResolvedValue(mockPosts);

    await act(async () => {
      await result.current.fetchPosts();
    });

    expect(result.current.error).toBe('');
    expect(result.current.posts).toEqual(mockPosts);
  });

  it('returns an empty array when refreshing with a non-array response', async () => {
    const { result } = renderHook(() => usePosts());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    postService.getAllPosts.mockResolvedValue(null);

    await act(async () => {
      await result.current.fetchPosts();
    });

    expect(result.current.posts).toEqual([]);
    expect(result.current.loading).toBe(false);
  });

  // Refresh errors

  it('sets an error when refreshing posts fails', async () => {
    const { result } = renderHook(() => usePosts());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    const error = new Error('Refresh failed');

    postService.getAllPosts.mockRejectedValue(error);

    await act(async () => {
      await result.current.fetchPosts();
    });

    expect(getErrorMessage).toHaveBeenCalledWith(error, 'Unable to load posts. Please try again.');

    expect(result.current.error).toBe('Unable to load posts. Please try again.');

    expect(result.current.loading).toBe(false);
  });

  it('preserves existing posts when refreshing fails', async () => {
    const { result } = renderHook(() => usePosts());

    await waitFor(() => {
      expect(result.current.posts).toEqual(mockPosts);
    });

    postService.getAllPosts.mockRejectedValue(new Error('Network error'));

    await act(async () => {
      await result.current.fetchPosts();
    });

    expect(result.current.posts).toEqual(mockPosts);
    expect(result.current.error).not.toBe('');
  });

  // Callback stability

  it('maintains a stable fetchPosts reference between renders', async () => {
    const { result, rerender } = renderHook(() => usePosts());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    const originalFetchPosts = result.current.fetchPosts;

    rerender();

    expect(result.current.fetchPosts).toBe(originalFetchPosts);
  });

  // Unmount behavior

  it('does not update state from the initial request after unmount', async () => {
    let resolveRequest;

    postService.getAllPosts.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveRequest = resolve;
        }),
    );

    const { unmount } = renderHook(() => usePosts());

    unmount();

    await act(async () => {
      resolveRequest(mockPosts);
    });

    expect(postService.getAllPosts).toHaveBeenCalledTimes(1);
  });
});
