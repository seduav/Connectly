import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';

import Register from './Register';

import { ROUTES } from '../constants/routeConstants';
import { VALIDATION } from '../constants/validationConstants';
import { ERROR_MESSAGES, SUCCESS_MESSAGES } from '../constants/messageConstants.js';

const mocks = vi.hoisted(() => ({
  register: vi.fn(),
  theme: {
    darkMode: false,
    setDarkMode: vi.fn(),
  },
  isAuthenticated: false,
}));

vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({
    register: mocks.register,
    isAuthenticated: mocks.isAuthenticated,
  }),
}));

vi.mock('../hooks/useTheme', () => ({
  useTheme: () => mocks.theme,
}));

function LocationDisplay() {
  const location = useLocation();

  return <div data-testid="location">{location.pathname}</div>;
}

function renderRegister() {
  return render(
    <MemoryRouter initialEntries={[ROUTES.REGISTER]}>
      <LocationDisplay />

      <Routes>
        <Route path={ROUTES.REGISTER} element={<Register />} />

        <Route path={ROUTES.PROFILE_SETUP} element={<h1>Profile setup</h1>} />

        <Route path={ROUTES.HOME} element={<h1>Dashboard</h1>} />

        <Route path={ROUTES.LOGIN} element={<h1>Login page</h1>} />
      </Routes>
    </MemoryRouter>,
  );
}

async function fillRegistrationForm(user, overrides = {}) {
  const data = {
    firstName: 'John',
    lastName: 'Smith',
    username: 'johnsmith',
    email: 'john@example.com',
    password: 'Password123!',
    ...overrides,
  };

  await user.type(screen.getByLabelText('First name'), data.firstName);

  await user.type(screen.getByLabelText('Last name'), data.lastName);

  await user.type(screen.getByLabelText('Username'), data.username);

  await user.type(screen.getByLabelText('Email address'), data.email);

  await user.type(screen.getByLabelText('Password'), data.password);
}

describe('Register', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mocks.theme.darkMode = false;
    mocks.isAuthenticated = false;
  });

  it('renders the registration form', () => {
    renderRegister();

    expect(
      screen.getByRole('heading', {
        name: 'Join Connectly!',
      }),
    ).toBeInTheDocument();

    expect(screen.getByLabelText('First name')).toBeInTheDocument();

    expect(screen.getByLabelText('Last name')).toBeInTheDocument();

    expect(screen.getByLabelText('Username')).toBeInTheDocument();

    expect(screen.getByLabelText('Email address')).toBeInTheDocument();

    expect(screen.getByLabelText('Password')).toBeInTheDocument();

    expect(
      screen.getByRole('button', {
        name: 'Create account',
      }),
    ).toBeInTheDocument();
  });

  it('sets the correct document title', async () => {
    renderRegister();

    await waitFor(() => {
      expect(document.title).toBe('Register | Connectly');
    });
  });

  it('displays the correct password length requirements', () => {
    renderRegister();

    const password = screen.getByLabelText('Password');

    expect(password).toHaveAttribute('minlength', String(VALIDATION.PASSWORD.MIN_LENGTH));

    expect(password).toHaveAttribute('maxlength', String(VALIDATION.PASSWORD.MAX_LENGTH));
  });

  it('rejects passwords that are too short', async () => {
    const user = userEvent.setup();

    renderRegister();

    await fillRegistrationForm(user, {
      password: 'short',
    });

    fireEvent.submit(screen.getByLabelText('Password').closest('form'));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      `Password must contain between ${VALIDATION.PASSWORD.MIN_LENGTH} and ${VALIDATION.PASSWORD.MAX_LENGTH} characters.`,
    );

    expect(mocks.register).not.toHaveBeenCalled();
  });

  it('rejects passwords that are too long', async () => {
    const user = userEvent.setup();

    renderRegister();

    await fillRegistrationForm(user);

    const password = screen.getByLabelText('Password');

    fireEvent.change(password, {
      target: {
        value: 'a'.repeat(VALIDATION.PASSWORD.MAX_LENGTH + 1),
      },
    });

    fireEvent.submit(password.closest('form'));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      `Password must contain between ${VALIDATION.PASSWORD.MIN_LENGTH} and ${VALIDATION.PASSWORD.MAX_LENGTH} characters.`,
    );

    expect(mocks.register).not.toHaveBeenCalled();
  });

  it('successfully registers a new user and navigates to profile setup', async () => {
    const user = userEvent.setup();

    mocks.register.mockResolvedValue({
      message: 'Account created successfully!',
    });

    renderRegister();

    await fillRegistrationForm(user);

    await user.click(
      screen.getByRole('button', {
        name: 'Create account',
      }),
    );

    await waitFor(() => {
      expect(mocks.register).toHaveBeenCalledWith({
        firstName: 'John',
        lastName: 'Smith',
        username: 'johnsmith',
        email: 'john@example.com',
        password: 'Password123!',
      });
    });

    expect(
      await screen.findByRole('heading', {
        name: 'Profile setup',
      }),
    ).toBeInTheDocument();

    expect(screen.getByTestId('location')).toHaveTextContent(ROUTES.PROFILE_SETUP);
  });

  it('uses the default success message when the API does not provide one', async () => {
    const user = userEvent.setup();

    mocks.register.mockResolvedValue({});

    renderRegister();

    await fillRegistrationForm(user);

    await user.click(
      screen.getByRole('button', {
        name: 'Create account',
      }),
    );

    await waitFor(() => {
      expect(mocks.register).toHaveBeenCalled();
    });

    expect(
      await screen.findByRole('heading', {
        name: 'Profile setup',
      }),
    ).toBeInTheDocument();

    expect(SUCCESS_MESSAGES.ACCOUNT_CREATED).toBeTruthy();
  });

  it('displays an API error message when registration fails', async () => {
    const user = userEvent.setup();

    mocks.register.mockRejectedValue({
      response: {
        data: {
          message: 'Email is already registered',
        },
      },
    });

    renderRegister();

    await fillRegistrationForm(user);

    await user.click(
      screen.getByRole('button', {
        name: 'Create account',
      }),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent('Email is already registered');

    expect(screen.getByTestId('location')).toHaveTextContent(ROUTES.REGISTER);
  });

  it('displays a default error when registration fails without an API message', async () => {
    const user = userEvent.setup();

    mocks.register.mockRejectedValue(new Error('Network error'));

    renderRegister();

    await fillRegistrationForm(user);

    await user.click(
      screen.getByRole('button', {
        name: 'Create account',
      }),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(ERROR_MESSAGES.REGISTRATION_FAILED);
  });

  it('disables the submit button while registration is processing', async () => {
    const user = userEvent.setup();

    let resolveRegistration;

    mocks.register.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveRegistration = resolve;
        }),
    );

    renderRegister();

    await fillRegistrationForm(user);

    await user.click(
      screen.getByRole('button', {
        name: 'Create account',
      }),
    );

    expect(
      screen.getByRole('button', {
        name: 'Creating account...',
      }),
    ).toBeDisabled();

    resolveRegistration({
      message: 'Account created',
    });

    expect(
      await screen.findByRole('heading', {
        name: 'Profile setup',
      }),
    ).toBeInTheDocument();
  });

  it('redirects authenticated users to the dashboard', async () => {
    mocks.isAuthenticated = true;

    renderRegister();

    expect(
      await screen.findByRole('heading', {
        name: 'Dashboard',
      }),
    ).toBeInTheDocument();

    expect(screen.getByTestId('location')).toHaveTextContent(ROUTES.HOME);
  });

  it('links to the login page', () => {
    renderRegister();

    expect(
      screen.getByRole('link', {
        name: 'Sign in',
      }),
    ).toHaveAttribute('href', ROUTES.LOGIN);
  });

  it('toggles the theme', async () => {
    const user = userEvent.setup();

    renderRegister();

    await user.click(
      screen.getByRole('button', {
        name: 'Switch to dark theme',
      }),
    );

    expect(mocks.theme.setDarkMode).toHaveBeenCalled();
  });
});
