import { describe, it, expect, vi, beforeEach } from 'vitest';

import { renderHook, waitFor, act } from '@testing-library/react';

import useSuggestions from './useSuggestions';
import userService from '../services/userService';

vi.mock('../services/userService', () => ({
  default: {
    getSuggestions: vi.fn(),
  },
}));

describe('useSuggestions', () => {
  const mockSuggestions = [
    {
      id: 1,
      username: 'john',
      firstName: 'John',
      lastName: 'Doe',
    },
    {
      id: 2,
      username: 'jane',
      firstName: 'Jane',
      lastName: 'Smith',
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();

    userService.getSuggestions.mockResolvedValue(mockSuggestions);
  });

  // Initial state

  it('initializes with the correct default state', () => {
    const { result } = renderHook(() => useSuggestions());

    expect(result.current.suggestions).toEqual([]);
    expect(result.current.loading).toBe(true);
    expect(typeof result.current.fetchSuggestions).toBe('function');
  });

  // Automatic loading

  it('fetches suggestions when the hook mounts', async () => {
    const { result } = renderHook(() => useSuggestions());

    await waitFor(() => {
      expect(result.current.suggestions).toEqual(mockSuggestions);
    });

    expect(userService.getSuggestions).toHaveBeenCalledTimes(1);
    expect(result.current.loading).toBe(false);
  });

  it('sets loading to false after suggestions are loaded', async () => {
    const { result } = renderHook(() => useSuggestions());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });
  });

  it('returns an empty array when the API returns no suggestions', async () => {
    userService.getSuggestions.mockResolvedValue([]);

    const { result } = renderHook(() => useSuggestions());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.suggestions).toEqual([]);
  });

  // Fetch suggestions manually

  it('fetches suggestions successfully', async () => {
    const { result } = renderHook(() => useSuggestions());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    const updatedSuggestions = [
      {
        id: 3,
        username: 'alex',
        firstName: 'Alex',
        lastName: 'Brown',
      },
    ];

    userService.getSuggestions.mockResolvedValue(updatedSuggestions);

    await act(async () => {
      await result.current.fetchSuggestions();
    });

    expect(result.current.suggestions).toEqual(updatedSuggestions);

    expect(result.current.loading).toBe(false);
  });

  it('replaces existing suggestions with newly fetched suggestions', async () => {
    const { result } = renderHook(() => useSuggestions());

    await waitFor(() => {
      expect(result.current.suggestions).toEqual(mockSuggestions);
    });

    const updatedSuggestions = [
      {
        id: 4,
        username: 'mike',
      },
    ];

    userService.getSuggestions.mockResolvedValue(updatedSuggestions);

    await act(async () => {
      await result.current.fetchSuggestions();
    });

    expect(result.current.suggestions).toEqual(updatedSuggestions);

    expect(result.current.suggestions).toHaveLength(1);
  });

  it('sets loading to true when fetching suggestions manually', async () => {
    const { result } = renderHook(() => useSuggestions());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    let resolveRequest;

    userService.getSuggestions.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveRequest = resolve;
        }),
    );

    let request;

    act(() => {
      request = result.current.fetchSuggestions();
    });

    expect(result.current.loading).toBe(true);

    await act(async () => {
      resolveRequest(mockSuggestions);
      await request;
    });

    expect(result.current.loading).toBe(false);
  });

  it('does not set loading to true when fetchSuggestions receives false', async () => {
    const { result } = renderHook(() => useSuggestions());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    let resolveRequest;

    userService.getSuggestions.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveRequest = resolve;
        }),
    );

    let request;

    act(() => {
      request = result.current.fetchSuggestions(false);
    });

    expect(result.current.loading).toBe(false);

    await act(async () => {
      resolveRequest(mockSuggestions);
      await request;
    });

    expect(result.current.suggestions).toEqual(mockSuggestions);
  });

  it('handles invalid API responses by setting suggestions to an empty array', async () => {
    const { result } = renderHook(() => useSuggestions());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    userService.getSuggestions.mockResolvedValue(null);

    await act(async () => {
      await result.current.fetchSuggestions();
    });

    expect(result.current.suggestions).toEqual([]);
  });

  // Error handling

  it('handles API errors during initial loading', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    userService.getSuggestions.mockRejectedValue(new Error('Network error'));

    const { result } = renderHook(() => useSuggestions());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.suggestions).toEqual([]);

    expect(consoleSpy).toHaveBeenCalledWith('Unable to load suggestions:', expect.any(Error));

    consoleSpy.mockRestore();
  });

  it('handles errors when fetching suggestions manually', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const { result } = renderHook(() => useSuggestions());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    userService.getSuggestions.mockRejectedValue(new Error('Unable to fetch suggestions'));

    await act(async () => {
      await result.current.fetchSuggestions();
    });

    expect(result.current.loading).toBe(false);

    expect(consoleSpy).toHaveBeenCalledWith('Unable to load suggestions:', expect.any(Error));

    consoleSpy.mockRestore();
  });

  it('preserves existing suggestions when a manual fetch fails', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const { result } = renderHook(() => useSuggestions());

    await waitFor(() => {
      expect(result.current.suggestions).toEqual(mockSuggestions);
    });

    userService.getSuggestions.mockRejectedValue(new Error('Network error'));

    await act(async () => {
      await result.current.fetchSuggestions();
    });

    expect(result.current.suggestions).toEqual(mockSuggestions);

    consoleSpy.mockRestore();
  });

  it('sets loading to false after a failed manual fetch', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const { result } = renderHook(() => useSuggestions());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    userService.getSuggestions.mockRejectedValue(new Error('Network error'));

    await act(async () => {
      await result.current.fetchSuggestions();
    });

    expect(result.current.loading).toBe(false);

    consoleSpy.mockRestore();
  });

  // Function stability

  it('keeps fetchSuggestions reference stable between renders', async () => {
    const { result, rerender } = renderHook(() => useSuggestions());

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    const originalFunction = result.current.fetchSuggestions;

    rerender();

    expect(result.current.fetchSuggestions).toBe(originalFunction);
  });
});
