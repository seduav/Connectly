import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter, useLocation, Outlet } from 'react-router-dom';

import App from './App';

import { useAuth } from './hooks/useAuth';
import { useBackend } from './hooks/useBackend';

import { ROUTES } from './constants/routeConstants';

// Mock hooks
vi.mock('./hooks/useAuth', () => ({
  useAuth: vi.fn(),
}));

vi.mock('./hooks/useBackend', () => ({
  useBackend: vi.fn(),
}));

// Mock providers
vi.mock('./context/ThemeProvider', () => ({
  ThemeProvider: ({ children }) => <div data-testid="theme-provider">{children}</div>,
}));

vi.mock('./context/MessagesContext', () => ({
  MessagesProvider: ({ children }) => <div data-testid="messages-provider">{children}</div>,
}));

// Mock ProtectedRoute with basic authentication behavior
vi.mock('./routes/ProtectedRoute', async () => {
  const { Navigate, Outlet } = await import('react-router-dom');
  const { useAuth } = await import('./hooks/useAuth');

  function MockProtectedRoute() {
    const { isAuthenticated } = useAuth();

    return isAuthenticated ? <Outlet /> : <Navigate to="/login" replace />;
  }

  return {
    default: MockProtectedRoute,
  };
});

// Mock pages
vi.mock('./pages/Login', () => ({
  default: () => <div data-testid="login-page">Login Page</div>,
}));

vi.mock('./pages/Register', () => ({
  default: () => <div data-testid="register-page">Register Page</div>,
}));

vi.mock('./pages/ProfileSetup', () => ({
  default: () => <div data-testid="profile-setup-page">Profile Setup Page</div>,
}));

vi.mock('./pages/PublicHome', () => ({
  default: () => <div data-testid="public-home-page">Public Home Page</div>,
}));

vi.mock('./pages/Dashboard', () => ({
  default: () => <div data-testid="dashboard-page">Dashboard Page</div>,
}));

vi.mock('./pages/Explore', () => ({
  default: () => <div data-testid="explore-page">Explore Page</div>,
}));

vi.mock('./pages/Notifications', () => ({
  default: () => <div data-testid="notifications-page">Notifications Page</div>,
}));

vi.mock('./pages/Messages', () => ({
  default: () => <div data-testid="messages-page">Messages Page</div>,
}));

vi.mock('./pages/Profile', () => ({
  default: () => <div data-testid="profile-page">Profile Page</div>,
}));

vi.mock('./pages/Settings', () => ({
  default: () => <div data-testid="settings-page">Settings Page</div>,
}));

vi.mock('./pages/Info', () => ({
  default: () => <div data-testid="info-page">Info Page</div>,
}));

// Mock layout
vi.mock('./components/layout/DashboardLayout', () => ({
  default: () => (
    <div data-testid="dashboard-layout">
      <Outlet />
    </div>
  ),
}));

// Mock backend unavailable component
vi.mock('./components/common/BackendUnavailable.jsx', () => ({
  default: () => <div data-testid="backend-unavailable">Backend Unavailable</div>,
}));

// Helper component to inspect current location
function LocationDisplay() {
  const location = useLocation();

  return <div data-testid="current-location">{location.pathname}</div>;
}

// Render helper
function renderApp({
  route = ROUTES.PUBLIC_HOME,
  authenticated = false,
  loading = false,
  backendStatus = 'available',
  backendAvailable = true,
} = {}) {
  useAuth.mockReturnValue({
    isAuthenticated: authenticated,
    loading,
    user: authenticated ? { id: 'user-123' } : null,
  });

  useBackend.mockReturnValue({
    status: backendStatus,
    isAvailable: backendAvailable,
  });

  return render(
    <MemoryRouter initialEntries={[route]}>
      <App />
      <LocationDisplay />
    </MemoryRouter>,
  );
}

describe('App component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // Backend states
  describe('Backend availability', () => {
    it('displays the connecting message while backend is checking', () => {
      renderApp({
        backendStatus: 'checking',
        backendAvailable: false,
      });

      expect(screen.getByText('Connecting to Connectly...')).toBeInTheDocument();

      expect(screen.getByText('', { selector: '.loading-spinner' })).toBeInTheDocument();
    });

    it('renders BackendUnavailable when backend is unavailable', () => {
      renderApp({
        backendStatus: 'unavailable',
        backendAvailable: false,
      });

      expect(screen.getByTestId('backend-unavailable')).toBeInTheDocument();
    });

    it('does not render application routes when backend is unavailable', () => {
      renderApp({
        backendAvailable: false,
      });

      expect(screen.queryByTestId('public-home-page')).not.toBeInTheDocument();

      expect(screen.queryByTestId('theme-provider')).not.toBeInTheDocument();
    });

    it('prioritizes backend checking over authentication loading', () => {
      renderApp({
        backendStatus: 'checking',
        backendAvailable: false,
        loading: true,
      });

      expect(screen.getByText('Connecting to Connectly...')).toBeInTheDocument();

      expect(screen.queryByText('Loading Connectly...')).not.toBeInTheDocument();
    });

    it('prioritizes backend unavailability over authentication loading', () => {
      renderApp({
        backendAvailable: false,
        loading: true,
      });

      expect(screen.getByTestId('backend-unavailable')).toBeInTheDocument();

      expect(screen.queryByText('Loading Connectly...')).not.toBeInTheDocument();
    });
  });

  // Authentication loading
  describe('Authentication loading', () => {
    it('displays loading message while authentication is loading', () => {
      renderApp({
        loading: true,
      });

      expect(screen.getByText('Loading Connectly...')).toBeInTheDocument();
    });

    it('does not render routes while authentication is loading', () => {
      renderApp({
        loading: true,
      });

      expect(screen.queryByTestId('public-home-page')).not.toBeInTheDocument();
    });
  });

  // Public homepage
  describe('Public homepage', () => {
    it('renders the public homepage for unauthenticated users', () => {
      renderApp({
        authenticated: false,
        route: ROUTES.PUBLIC_HOME,
      });

      expect(screen.getByTestId('public-home-page')).toBeInTheDocument();
    });

    it('redirects authenticated users from public homepage to dashboard', async () => {
      renderApp({
        authenticated: true,
        route: ROUTES.PUBLIC_HOME,
      });

      await waitFor(() => {
        expect(screen.getByTestId('current-location')).toHaveTextContent(ROUTES.HOME);
      });

      expect(screen.queryByTestId('public-home-page')).not.toBeInTheDocument();
    });
  });

  // Login
  describe('Login route', () => {
    it('renders login page for unauthenticated users', () => {
      renderApp({
        authenticated: false,
        route: ROUTES.LOGIN,
      });

      expect(screen.getByTestId('login-page')).toBeInTheDocument();
    });

    it('redirects authenticated users from login to dashboard', async () => {
      renderApp({
        authenticated: true,
        route: ROUTES.LOGIN,
      });

      await waitFor(() => {
        expect(screen.getByTestId('current-location')).toHaveTextContent(ROUTES.HOME);
      });

      expect(screen.queryByTestId('login-page')).not.toBeInTheDocument();
    });
  });

  // Registration
  describe('Registration route', () => {
    it('renders registration page', () => {
      renderApp({
        route: ROUTES.REGISTER,
      });

      expect(screen.getByTestId('register-page')).toBeInTheDocument();
    });

    it('allows registration route to render for authenticated users', () => {
      renderApp({
        authenticated: true,
        route: ROUTES.REGISTER,
      });

      expect(screen.getByTestId('register-page')).toBeInTheDocument();
    });
  });

  // Protected routes
  describe('Protected routes', () => {
    it('redirects unauthenticated users from dashboard to login', async () => {
      renderApp({
        authenticated: false,
        route: ROUTES.HOME,
      });

      await waitFor(() => {
        expect(screen.getByTestId('current-location')).toHaveTextContent(ROUTES.LOGIN);
      });

      expect(screen.queryByTestId('dashboard-page')).not.toBeInTheDocument();
    });

    it('renders dashboard for authenticated users', () => {
      renderApp({
        authenticated: true,
        route: ROUTES.HOME,
      });

      expect(screen.getByTestId('dashboard-page')).toBeInTheDocument();
    });

    it('allows authenticated users to access profile setup', () => {
      renderApp({
        authenticated: true,
        route: ROUTES.PROFILE_SETUP,
      });

      expect(screen.getByTestId('profile-setup-page')).toBeInTheDocument();
    });

    it('redirects unauthenticated users from profile setup to login', async () => {
      renderApp({
        authenticated: false,
        route: ROUTES.PROFILE_SETUP,
      });

      await waitFor(() => {
        expect(screen.getByTestId('current-location')).toHaveTextContent(ROUTES.LOGIN);
      });

      expect(screen.queryByTestId('profile-setup-page')).not.toBeInTheDocument();
    });
  });

  // Dashboard nested routes
  describe('Dashboard nested routes', () => {
    it('renders DashboardLayout around dashboard pages', () => {
      renderApp({
        authenticated: true,
        route: ROUTES.HOME,
      });

      expect(screen.getByTestId('dashboard-layout')).toBeInTheDocument();
    });

    it('renders MessagesProvider around DashboardLayout', () => {
      renderApp({
        authenticated: true,
        route: ROUTES.HOME,
      });

      const provider = screen.getByTestId('messages-provider');
      const layout = screen.getByTestId('dashboard-layout');

      expect(provider).toContainElement(layout);
    });

    it('renders Explore page', () => {
      renderApp({
        authenticated: true,
        route: `${ROUTES.HOME}/explore`,
      });

      expect(screen.getByTestId('explore-page')).toBeInTheDocument();
    });

    it('renders Notifications page', () => {
      renderApp({
        authenticated: true,
        route: `${ROUTES.HOME}/notifications`,
      });

      expect(screen.getByTestId('notifications-page')).toBeInTheDocument();
    });

    it('renders Messages page', () => {
      renderApp({
        authenticated: true,
        route: `${ROUTES.HOME}/messages`,
      });

      expect(screen.getByTestId('messages-page')).toBeInTheDocument();
    });

    it('renders Profile page', () => {
      renderApp({
        authenticated: true,
        route: `${ROUTES.HOME}/profile`,
      });

      expect(screen.getByTestId('profile-page')).toBeInTheDocument();
    });

    it('renders Profile page with username parameter', () => {
      renderApp({
        authenticated: true,
        route: `${ROUTES.HOME}/profile/johndoe`,
      });

      expect(screen.getByTestId('profile-page')).toBeInTheDocument();
    });

    it('renders Settings page', () => {
      renderApp({
        authenticated: true,
        route: `${ROUTES.HOME}/settings`,
      });

      expect(screen.getByTestId('settings-page')).toBeInTheDocument();
    });

    it.each(['about', 'help', 'privacy', 'terms'])('renders Info page for the %s route', (path) => {
      renderApp({
        authenticated: true,
        route: `${ROUTES.HOME}/${path}`,
      });

      expect(screen.getByTestId('info-page')).toBeInTheDocument();
    });

    it('redirects unauthenticated users from nested dashboard routes', async () => {
      renderApp({
        authenticated: false,
        route: `${ROUTES.HOME}/messages`,
      });

      await waitFor(() => {
        expect(screen.getByTestId('current-location')).toHaveTextContent(ROUTES.LOGIN);
      });

      expect(screen.queryByTestId('messages-page')).not.toBeInTheDocument();
    });
  });

  // Theme provider
  describe('ThemeProvider', () => {
    it('wraps application routes with ThemeProvider', () => {
      renderApp({
        authenticated: false,
        route: ROUTES.PUBLIC_HOME,
      });

      expect(screen.getByTestId('theme-provider')).toContainElement(
        screen.getByTestId('public-home-page'),
      );
    });
  });

  // Unknown routes
  describe('Unknown routes', () => {
    it('redirects unknown routes to public homepage', async () => {
      renderApp({
        route: '/unknown-route',
        authenticated: false,
      });

      await waitFor(() => {
        expect(screen.getByTestId('current-location')).toHaveTextContent(ROUTES.PUBLIC_HOME);
      });

      expect(screen.getByTestId('public-home-page')).toBeInTheDocument();
    });

    it('redirects unknown routes to public homepage for authenticated users', async () => {
      renderApp({
        route: '/unknown-route',
        authenticated: true,
      });

      await waitFor(() => {
        expect(screen.getByTestId('current-location')).toHaveTextContent(ROUTES.HOME);
      });

      expect(screen.getByTestId('dashboard-page')).toBeInTheDocument();
    });
  });
});
