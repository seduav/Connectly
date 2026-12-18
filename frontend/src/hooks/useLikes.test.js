import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';

import useLikes from './useLikes';
import likeService from '../services/likeService';

vi.mock('../services/likeService', () => ({
  default: {
    getLikesCount: vi.fn(),
    hasUserLikedPost: vi.fn(),
    toggleLike: vi.fn(),
  },
}));

describe('useLikes', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    vi.spyOn(console, 'error').mockImplementation(() => {});

    likeService.getLikesCount.mockResolvedValue({
      likesCount: 10,
    });

    likeService.hasUserLikedPost.mockResolvedValue({
      liked: false,
    });

    likeService.toggleLike.mockResolvedValue({
      liked: true,
      likesCount: 11,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('initializes with default state', () => {
    const { result } = renderHook(() => useLikes(1));

    expect(result.current.liked).toBe(false);
    expect(result.current.likesCount).toBe(0);
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBe('');
  });

  it('loads the initial likes count', async () => {
    const { result } = renderHook(() => useLikes(1));

    await waitFor(() => {
      expect(result.current.likesCount).toBe(10);
    });

    expect(likeService.getLikesCount).toHaveBeenCalledWith(1);
  });

  it('loads whether the current user liked the post', async () => {
    likeService.hasUserLikedPost.mockResolvedValue({
      liked: true,
    });

    const { result } = renderHook(() => useLikes(1));

    await waitFor(() => {
      expect(result.current.liked).toBe(true);
    });

    expect(likeService.hasUserLikedPost).toHaveBeenCalledWith(1);
  });

  it('supports countResponse.count as an alternative count property', async () => {
    likeService.getLikesCount.mockResolvedValue({
      count: 25,
    });

    const { result } = renderHook(() => useLikes(1));

    await waitFor(() => {
      expect(result.current.likesCount).toBe(25);
    });
  });

  it('supports a numeric likes count response', async () => {
    likeService.getLikesCount.mockResolvedValue(35);

    const { result } = renderHook(() => useLikes(1));

    await waitFor(() => {
      expect(result.current.likesCount).toBe(35);
    });
  });

  it('defaults the likes count to zero when the response has no count', async () => {
    likeService.getLikesCount.mockResolvedValue({});

    const { result } = renderHook(() => useLikes(1));

    await waitFor(() => {
      expect(likeService.getLikesCount).toHaveBeenCalled();
      expect(likeService.hasUserLikedPost).toHaveBeenCalled();
    });

    expect(result.current.likesCount).toBe(0);
  });

  it('defaults liked to false when the API returns no liked property', async () => {
    likeService.hasUserLikedPost.mockResolvedValue({});

    const { result } = renderHook(() => useLikes(1));

    await waitFor(() => {
      expect(likeService.hasUserLikedPost).toHaveBeenCalled();
    });

    expect(result.current.liked).toBe(false);
  });

  it('toggles a like successfully', async () => {
    const { result } = renderHook(() => useLikes(1));

    await waitFor(() => {
      expect(result.current.likesCount).toBe(10);
    });

    await act(async () => {
      await result.current.toggleLike();
    });

    expect(likeService.toggleLike).toHaveBeenCalledWith(1);

    expect(result.current.liked).toBe(true);
    expect(result.current.likesCount).toBe(11);
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBe('');
  });

  it('removes a like successfully', async () => {
    likeService.hasUserLikedPost.mockResolvedValue({
      liked: true,
    });

    likeService.getLikesCount.mockResolvedValue({
      likesCount: 10,
    });

    likeService.toggleLike.mockResolvedValue({
      liked: false,
      likesCount: 9,
    });

    const { result } = renderHook(() => useLikes(1));

    await waitFor(() => {
      expect(result.current.liked).toBe(true);
    });

    await act(async () => {
      await result.current.toggleLike();
    });

    expect(result.current.liked).toBe(false);
    expect(result.current.likesCount).toBe(9);
  });

  it('sets loading while toggling a like', async () => {
    let resolveToggle;

    likeService.toggleLike.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveToggle = resolve;
        }),
    );

    const { result } = renderHook(() => useLikes(1));

    await waitFor(() => {
      expect(result.current.likesCount).toBe(10);
    });

    act(() => {
      result.current.toggleLike();
    });

    await waitFor(() => {
      expect(result.current.loading).toBe(true);
    });

    await act(async () => {
      resolveToggle({
        liked: true,
        likesCount: 11,
      });
    });

    expect(result.current.loading).toBe(false);
    expect(result.current.liked).toBe(true);
  });

  it('sets an error when toggling a like fails', async () => {
    likeService.toggleLike.mockRejectedValue(new Error('Network error'));

    const { result } = renderHook(() => useLikes(1));

    await act(async () => {
      await result.current.toggleLike();
    });

    expect(result.current.error).toBe('Unable to update like.');

    expect(result.current.loading).toBe(false);
  });

  it('clears the previous error when toggling again', async () => {
    likeService.toggleLike.mockRejectedValueOnce(new Error('Network error')).mockResolvedValueOnce({
      liked: true,
      likesCount: 11,
    });

    const { result } = renderHook(() => useLikes(1));

    await act(async () => {
      await result.current.toggleLike();
    });

    expect(result.current.error).toBe('Unable to update like.');

    await act(async () => {
      await result.current.toggleLike();
    });

    expect(result.current.error).toBe('');
    expect(result.current.liked).toBe(true);
  });

  it('sets an error when loading the likes count fails', async () => {
    likeService.getLikesCount.mockRejectedValue(new Error('Network error'));

    const { result } = renderHook(() => useLikes(1));

    await waitFor(() => {
      expect(result.current.error).toBe('Unable to load likes count.');
    });

    expect(likeService.hasUserLikedPost).toHaveBeenCalledWith(1);
  });

  it('defaults liked to false when checking liked status fails', async () => {
    likeService.hasUserLikedPost.mockRejectedValue(new Error('Network error'));

    const { result } = renderHook(() => useLikes(1));

    await waitFor(() => {
      expect(likeService.hasUserLikedPost).toHaveBeenCalled();
    });

    expect(result.current.liked).toBe(false);
  });

  it('loads likes for a new post when postId changes', async () => {
    const { result, rerender } = renderHook(({ postId }) => useLikes(postId), {
      initialProps: {
        postId: 1,
      },
    });

    await waitFor(() => {
      expect(result.current.likesCount).toBe(10);
    });

    likeService.getLikesCount.mockResolvedValue({
      likesCount: 20,
    });

    likeService.hasUserLikedPost.mockResolvedValue({
      liked: true,
    });

    rerender({
      postId: 2,
    });

    await waitFor(() => {
      expect(result.current.likesCount).toBe(20);
      expect(result.current.liked).toBe(true);
    });

    expect(likeService.getLikesCount).toHaveBeenLastCalledWith(2);

    expect(likeService.hasUserLikedPost).toHaveBeenLastCalledWith(2);
  });

  it('does not update state from an outdated request after unmount', async () => {
    let resolveCount;

    likeService.getLikesCount.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveCount = resolve;
        }),
    );

    const { unmount } = renderHook(() => useLikes(1));

    unmount();

    await act(async () => {
      resolveCount({
        likesCount: 100,
      });
    });

    expect(likeService.getLikesCount).toHaveBeenCalledWith(1);
  });
});
