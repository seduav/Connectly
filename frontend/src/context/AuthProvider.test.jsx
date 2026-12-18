import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { AuthProvider } from './AuthProvider';
import { useAuth } from '../hooks/useAuth';

import authService from '../services/authService';
import { useBackend } from '../hooks/useBackend';
import { invalidateAuthSession } from '../services/api';
import { STORAGE_KEYS } from '../constants/storageConstants';
import { ERROR_MESSAGES } from '../constants/messageConstants.js';

vi.mock('../services/authService', () => ({
  default: {
    login: vi.fn(),
    logout: vi.fn(),
    register: vi.fn(),
    refresh: vi.fn(),
    getCurrentUser: vi.fn(),
    updateProfile: vi.fn(),
    clearLocalAuthentication: vi.fn(),
  },
}));

vi.mock('../hooks/useBackend', () => ({
  useBackend: vi.fn(),
}));

vi.mock('../services/api', () => ({
  invalidateAuthSession: vi.fn(),
}));

vi.mock('../utils/userNormalizer', () => ({
  normalizeUser: vi.fn((user) => ({
    ...user,
    normalized: true,
  })),
}));

function TestConsumer() {
  const { user, loading, isAuthenticated, login, register, logout, updateProfile, refreshUser } =
    useAuth();

  return (
    <div>
      <p data-testid="loading">{String(loading)}</p>
      <p data-testid="authenticated">{String(isAuthenticated)}</p>
      <p data-testid="user">{user?.name || 'No user'}</p>

      <button
        onClick={async () => {
          try {
            await login({
              email: 'john@example.com',
              password: 'password123',
            });
          } catch (error) {
            // Display the error for testing.
            document.body.dataset.loginError = error.message;
          }
        }}
      >
        Login
      </button>

      <button
        onClick={() =>
          register({
            name: 'John',
            email: 'john@example.com',
            password: 'password123',
          })
        }
      >
        Register
      </button>

      <button onClick={logout}>Logout</button>

      <button onClick={() => updateProfile({ name: 'Updated John' })}>Update profile</button>

      <button onClick={refreshUser}>Refresh user</button>
    </div>
  );
}

function renderAuthProvider() {
  return render(
    <AuthProvider>
      <TestConsumer />
    </AuthProvider>,
  );
}

describe('AuthProvider', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();

    useBackend.mockReturnValue({
      isAvailable: false,
      availabilityRevision: 0,
    });

    authService.getCurrentUser.mockResolvedValue({
      id: 1,
      name: 'John',
      email: 'john@example.com',
    });

    authService.refresh.mockResolvedValue({
      accessToken: 'test-token',
    });

    authService.logout.mockResolvedValue();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('starts in a loading state', async () => {
    let resolveRefresh;

    authService.refresh.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveRefresh = resolve;
        }),
    );

    renderAuthProvider();

    expect(screen.getByTestId('loading')).toHaveTextContent('true');

    await act(async () => {
      resolveRefresh({ accessToken: 'test-token' });
    });

    await waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('false');
    });
  });

  it('starts unauthenticated when no token exists and refresh fails', async () => {
    authService.refresh.mockRejectedValue({
      response: { status: 401 },
    });

    renderAuthProvider();

    await waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('false');
    });

    expect(screen.getByTestId('authenticated')).toHaveTextContent('false');
    expect(screen.getByTestId('user')).toHaveTextContent('No user');
  });

  it('restores an authenticated user from an existing token', async () => {
    localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, 'existing-token');

    renderAuthProvider();

    await waitFor(() => {
      expect(screen.getByTestId('authenticated')).toHaveTextContent('true');
    });

    expect(screen.getByTestId('user')).toHaveTextContent('John');
    expect(authService.getCurrentUser).toHaveBeenCalledOnce();
    expect(authService.refresh).not.toHaveBeenCalled();
  });

  it('refreshes the session when no access token exists', async () => {
    authService.refresh.mockImplementation(async () => {
      localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, 'refreshed-token');

      return { accessToken: 'refreshed-token' };
    });

    renderAuthProvider();

    await waitFor(() => {
      expect(screen.getByTestId('authenticated')).toHaveTextContent('true');
    });

    expect(authService.refresh).toHaveBeenCalledOnce();
    expect(authService.getCurrentUser).toHaveBeenCalledOnce();
  });

  it('logs in successfully', async () => {
    const user = userEvent.setup();

    authService.login.mockImplementation(async () => {
      localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, 'new-token');
    });

    renderAuthProvider();

    await waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('false');
    });

    await user.click(screen.getByRole('button', { name: 'Login' }));

    await waitFor(() => {
      expect(screen.getByTestId('authenticated')).toHaveTextContent('true');
    });

    expect(authService.login).toHaveBeenCalledWith({
      email: 'john@example.com',
      password: 'password123',
    });

    expect(screen.getByTestId('user')).toHaveTextContent('John');
  });

  it('rejects login when the access token is missing', async () => {
    const user = userEvent.setup();

    authService.login.mockResolvedValue({});

    renderAuthProvider();

    await waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('false');
    });

    await user.click(screen.getByRole('button', { name: 'Login' }));

    await waitFor(() => {
      expect(document.body.dataset.loginError).toBe(ERROR_MESSAGES.AUTHENTICATION_FAILED);
    });
  });

  it('logs out and clears authentication state', async () => {
    const user = userEvent.setup();

    localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, 'existing-token');

    renderAuthProvider();

    await waitFor(() => {
      expect(screen.getByTestId('authenticated')).toHaveTextContent('true');
    });

    await user.click(screen.getByRole('button', { name: 'Logout' }));

    await waitFor(() => {
      expect(screen.getByTestId('authenticated')).toHaveTextContent('false');
    });

    expect(screen.getByTestId('user')).toHaveTextContent('No user');
    expect(authService.clearLocalAuthentication).toHaveBeenCalled();
    expect(authService.logout).toHaveBeenCalledOnce();
    expect(invalidateAuthSession).toHaveBeenCalled();
  });

  it('updates the user profile', async () => {
    const user = userEvent.setup();

    localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, 'existing-token');

    authService.updateProfile.mockResolvedValue({
      name: 'Updated John',
    });

    renderAuthProvider();

    await waitFor(() => {
      expect(screen.getByTestId('authenticated')).toHaveTextContent('true');
    });

    await user.click(screen.getByRole('button', { name: 'Update profile' }));

    await waitFor(() => {
      expect(screen.getByTestId('user')).toHaveTextContent('Updated John');
    });

    expect(authService.updateProfile).toHaveBeenCalledWith({
      name: 'Updated John',
    });
  });

  it('refreshes the current user', async () => {
    const user = userEvent.setup();

    localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, 'existing-token');

    authService.getCurrentUser
      .mockResolvedValueOnce({
        id: 1,
        name: 'John',
      })
      .mockResolvedValueOnce({
        id: 1,
        name: 'John Updated',
      });

    renderAuthProvider();

    await waitFor(() => {
      expect(screen.getByTestId('user')).toHaveTextContent('John');
    });

    await user.click(screen.getByRole('button', { name: 'Refresh user' }));

    await waitFor(() => {
      expect(screen.getByTestId('user')).toHaveTextContent('John Updated');
    });
  });

  it('clears authentication after an unauthorized event', async () => {
    localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, 'existing-token');

    renderAuthProvider();

    await waitFor(() => {
      expect(screen.getByTestId('authenticated')).toHaveTextContent('true');
    });

    act(() => {
      window.dispatchEvent(new Event('connectly:unauthorized'));
    });

    await waitFor(() => {
      expect(screen.getByTestId('authenticated')).toHaveTextContent('false');
    });

    expect(screen.getByTestId('user')).toHaveTextContent('No user');
    expect(authService.clearLocalAuthentication).toHaveBeenCalled();
  });
});
