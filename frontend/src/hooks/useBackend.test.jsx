import { describe, it, expect } from 'vitest';

import { renderHook } from '@testing-library/react';

import { useBackend } from './useBackend';
import BackendContext from '../context/BackendProvider';

describe('useBackend', () => {
  it('throws an error when used outside BackendProvider', () => {
    expect(() => renderHook(() => useBackend())).toThrow(
      'useBackend must be used within BackendProvider',
    );
  });

  it('returns the backend context value', () => {
    const mockContext = {
      status: 'available',
      isAvailable: true,
      isChecking: false,
      availabilityRevision: 1,
      checkBackend: async () => true,
    };

    const wrapper = ({ children }) => (
      <BackendContext.Provider value={mockContext}>{children}</BackendContext.Provider>
    );

    const { result } = renderHook(() => useBackend(), {
      wrapper,
    });

    expect(result.current).toBe(mockContext);
    expect(result.current.status).toBe('available');
    expect(result.current.isAvailable).toBe(true);
    expect(result.current.isChecking).toBe(false);
  });
});
