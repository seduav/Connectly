import { describe, it, expect, vi } from 'vitest';

import { render, screen } from '@testing-library/react';
import { useContext } from 'react';

import { AuthContext } from './AuthContext';

describe('AuthContext', () => {
  it('should have null as default value', () => {
    expect(AuthContext._currentValue).toBe(null);
  });

  it('should provide authentication value to consumers', () => {
    const mockAuth = {
      user: {
        id: 1,
        name: 'John',
      },
      isAuthenticated: true,
      login: vi.fn(),
      logout: vi.fn(),
    };

    const TestComponent = () => {
      const auth = useContext(AuthContext);

      return <div>{auth.isAuthenticated ? 'Authenticated' : 'Not authenticated'}</div>;
    };

    render(
      <AuthContext.Provider value={mockAuth}>
        <TestComponent />
      </AuthContext.Provider>,
    );

    expect(screen.getByText('Authenticated')).toBeInTheDocument();
  });
});
