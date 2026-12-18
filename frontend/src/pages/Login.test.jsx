import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';

import Login from './Login';

import { ROUTES } from '../constants/routeConstants';
import { ERROR_MESSAGES } from '../constants/messageConstants.js';

const mocks = vi.hoisted(() => ({
  login: vi.fn(),
  setDarkMode: vi.fn(),
  theme: {
    darkMode: false,
    setDarkMode: vi.fn(),
  },
}));

vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({
    login: mocks.login,
  }),
}));

vi.mock('../hooks/useTheme', () => ({
  useTheme: () => mocks.theme,
}));

function LocationDisplay() {
  const location = useLocation();

  return <div data-testid="location">{location.pathname}</div>;
}

function renderLogin() {
  return render(
    <MemoryRouter initialEntries={[ROUTES.LOGIN]}>
      <LocationDisplay />

      <Routes>
        <Route path={ROUTES.LOGIN} element={<Login />} />
        <Route path={ROUTES.HOME} element={<h1>Dashboard</h1>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('Login', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mocks.theme.darkMode = false;
  });

  it('renders the login form', () => {
    renderLogin();

    expect(screen.getByRole('heading', { name: 'Welcome back!' })).toBeInTheDocument();

    expect(screen.getByLabelText('Email address')).toBeInTheDocument();

    expect(screen.getByLabelText('Password')).toBeInTheDocument();

    expect(screen.getByRole('button', { name: 'Sign in' })).toBeInTheDocument();
  });

  it('sets the correct document title', async () => {
    renderLogin();

    await waitFor(() => {
      expect(document.title).toBe('Login | Connectly');
    });
  });

  it('prevents submission when required fields are empty', async () => {
    const user = userEvent.setup();

    renderLogin();

    const email = screen.getByLabelText('Email address');
    const password = screen.getByLabelText('Password');

    expect(email).toBeRequired();
    expect(password).toBeRequired();

    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(mocks.login).not.toHaveBeenCalled();
  });

  it('submits credentials and navigates to dashboard', async () => {
    const user = userEvent.setup();

    mocks.login.mockResolvedValue();

    renderLogin();

    await user.type(screen.getByLabelText('Email address'), 'john@example.com');

    await user.type(screen.getByLabelText('Password'), 'password123');

    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() => {
      expect(mocks.login).toHaveBeenCalledWith({
        email: 'john@example.com',
        password: 'password123',
      });
    });

    expect(
      await screen.findByRole('heading', {
        name: 'Dashboard',
      }),
    ).toBeInTheDocument();

    expect(screen.getByTestId('location')).toHaveTextContent(ROUTES.HOME);
  });

  it('trims whitespace from the email address', async () => {
    const user = userEvent.setup();

    mocks.login.mockResolvedValue();

    renderLogin();

    await user.type(screen.getByLabelText('Email address'), '  john@example.com  ');

    await user.type(screen.getByLabelText('Password'), 'password123');

    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() => {
      expect(mocks.login).toHaveBeenCalledWith({
        email: 'john@example.com',
        password: 'password123',
      });
    });
  });

  it('displays invalid credentials error for 401 responses', async () => {
    const user = userEvent.setup();

    mocks.login.mockRejectedValue({
      response: { status: 401 },
    });

    renderLogin();

    await user.type(screen.getByLabelText('Email address'), 'john@example.com');

    await user.type(screen.getByLabelText('Password'), 'wrongpassword');

    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(ERROR_MESSAGES.INVALID_CREDENTIALS);
  });

  it('displays invalid credentials error for 403 responses', async () => {
    const user = userEvent.setup();

    mocks.login.mockRejectedValue({
      response: { status: 403 },
    });

    renderLogin();

    await user.type(screen.getByLabelText('Email address'), 'john@example.com');

    await user.type(screen.getByLabelText('Password'), 'wrongpassword');

    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(ERROR_MESSAGES.INVALID_CREDENTIALS);
  });

  it('displays backend error messages', async () => {
    const user = userEvent.setup();

    mocks.login.mockRejectedValue({
      response: {
        status: 500,
        data: {
          message: 'Server temporarily unavailable',
        },
      },
    });

    renderLogin();

    await user.type(screen.getByLabelText('Email address'), 'john@example.com');

    await user.type(screen.getByLabelText('Password'), 'password123');

    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Server temporarily unavailable');
  });

  it('displays a generic error when login fails without a message', async () => {
    const user = userEvent.setup();

    mocks.login.mockRejectedValue(new Error('Network error'));

    renderLogin();

    await user.type(screen.getByLabelText('Email address'), 'john@example.com');

    await user.type(screen.getByLabelText('Password'), 'password123');

    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Network error');
  });

  it('displays loading state while login is processing', async () => {
    const user = userEvent.setup();

    let resolveLogin;

    mocks.login.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveLogin = resolve;
        }),
    );

    renderLogin();

    await user.type(screen.getByLabelText('Email address'), 'john@example.com');

    await user.type(screen.getByLabelText('Password'), 'password123');

    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(screen.getByRole('button', { name: 'Signing in...' })).toBeDisabled();

    resolveLogin();

    await waitFor(() => {
      expect(
        screen.getByRole('heading', {
          name: 'Dashboard',
        }),
      ).toBeInTheDocument();
    });
  });

  it('toggles password visibility', async () => {
    const user = userEvent.setup();

    renderLogin();

    const passwordInput = screen.getByLabelText('Password');

    expect(passwordInput).toHaveAttribute('type', 'password');

    await user.click(screen.getByRole('button', { name: 'Show password' }));

    expect(passwordInput).toHaveAttribute('type', 'text');

    await user.click(screen.getByRole('button', { name: 'Hide password' }));

    expect(passwordInput).toHaveAttribute('type', 'password');
  });

  it('toggles between light and dark themes', async () => {
    const user = userEvent.setup();

    renderLogin();

    await user.click(screen.getByRole('button', { name: 'Switch to dark theme' }));

    expect(mocks.theme.setDarkMode).toHaveBeenCalled();
  });

  it('links to the registration page', () => {
    renderLogin();

    expect(screen.getByRole('link', { name: 'Create account' })).toHaveAttribute(
      'href',
      ROUTES.REGISTER,
    );
  });
});
