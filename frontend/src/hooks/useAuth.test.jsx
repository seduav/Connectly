import { describe, it, expect, vi } from 'vitest';

import { renderHook } from '@testing-library/react';

import { AuthContext } from '../context/AuthContext';
import { useAuth } from './useAuth';

describe('useAuth', () => {
  it('throws an error when used outside AuthProvider', () => {
    expect(() => {
      renderHook(() => useAuth());
    }).toThrow('useAuth must be used inside an AuthProvider');
  });

  it('returns authentication context when used inside AuthProvider', () => {
    const mockAuth = {
      user: {
        id: 1,
        name: 'John',
      },
      isAuthenticated: true,
      login: vi.fn(),
      logout: vi.fn(),
    };

    const wrapper = ({ children }) => (
      <AuthContext.Provider value={mockAuth}>{children}</AuthContext.Provider>
    );

    const { result } = renderHook(() => useAuth(), {
      wrapper,
    });

    expect(result.current).toBe(mockAuth);
  });

  it('returns unauthenticated context when user is not logged in', () => {
    const mockAuth = {
      user: null,
      isAuthenticated: false,
      login: vi.fn(),
      logout: vi.fn(),
    };

    const wrapper = ({ children }) => (
      <AuthContext.Provider value={mockAuth}>{children}</AuthContext.Provider>
    );

    const { result } = renderHook(() => useAuth(), {
      wrapper,
    });

    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.user).toBeNull();
  });
});
