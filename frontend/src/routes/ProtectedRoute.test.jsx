import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';

import ProtectedRoute from './ProtectedRoute';

import { ROUTES } from '../constants/routeConstants';
import { UI_MESSAGES } from '../constants/messageConstants.js';

const mocks = vi.hoisted(() => ({
  user: null,
  loading: false,
  isAuthenticated: false,
}));

vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({
    user: mocks.user,
    loading: mocks.loading,
    isAuthenticated: mocks.isAuthenticated,
  }),
}));

function LocationDisplay() {
  const location = useLocation();

  return <div data-testid="location">{location.pathname}</div>;
}

function renderProtectedRoute({ initialRoute = '/protected', allowedRoles } = {}) {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <LocationDisplay />

      <Routes>
        <Route path={ROUTES.LOGIN} element={<h1>Login page</h1>} />

        <Route path={ROUTES.HOME} element={<h1>Dashboard</h1>} />

        <Route element={<ProtectedRoute allowedRoles={allowedRoles} />}>
          <Route path="/protected" element={<h1>Protected content</h1>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe('ProtectedRoute', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mocks.user = null;
    mocks.loading = false;
    mocks.isAuthenticated = false;
  });

  it('displays loading state while authentication is loading', () => {
    mocks.loading = true;

    renderProtectedRoute({
      initialRoute: '/protected',
    });

    expect(screen.getByText(UI_MESSAGES.LOADING)).toBeInTheDocument();

    expect(
      screen.queryByRole('heading', {
        name: 'Protected content',
      }),
    ).not.toBeInTheDocument();

    expect(screen.getByTestId('location')).toHaveTextContent('/protected');
  });

  it('redirects unauthenticated users to login', () => {
    mocks.isAuthenticated = false;
    mocks.loading = false;

    renderProtectedRoute({
      initialRoute: '/protected',
    });

    expect(
      screen.getByRole('heading', {
        name: 'Login page',
      }),
    ).toBeInTheDocument();

    expect(screen.getByTestId('location')).toHaveTextContent(ROUTES.LOGIN);
  });

  it('allows authenticated users to access protected content', () => {
    mocks.user = {
      id: 1,
      username: 'johnsmith',
      role: 'USER',
    };

    mocks.isAuthenticated = true;

    renderProtectedRoute({
      initialRoute: '/protected',
    });

    expect(
      screen.getByRole('heading', {
        name: 'Protected content',
      }),
    ).toBeInTheDocument();
  });

  it('redirects users who do not have an allowed role', () => {
    mocks.user = {
      id: 1,
      username: 'johnsmith',
      role: 'USER',
    };

    mocks.isAuthenticated = true;

    renderProtectedRoute({
      initialRoute: '/protected',
      allowedRoles: ['ADMIN'],
    });

    expect(
      screen.getByRole('heading', {
        name: 'Dashboard',
      }),
    ).toBeInTheDocument();

    expect(screen.getByTestId('location')).toHaveTextContent(ROUTES.HOME);
  });

  it('allows users with an authorized role', () => {
    mocks.user = {
      id: 1,
      username: 'admin',
      role: 'ADMIN',
    };

    mocks.isAuthenticated = true;

    renderProtectedRoute({
      initialRoute: '/protected',
      allowedRoles: ['ADMIN'],
    });

    expect(
      screen.getByRole('heading', {
        name: 'Protected content',
      }),
    ).toBeInTheDocument();
  });

  it('allows any authenticated role when allowedRoles is undefined', () => {
    mocks.user = {
      id: 1,
      username: 'johnsmith',
      role: 'USER',
    };

    mocks.isAuthenticated = true;

    renderProtectedRoute({
      initialRoute: '/protected',
    });

    expect(
      screen.getByRole('heading', {
        name: 'Protected content',
      }),
    ).toBeInTheDocument();
  });

  it('redirects users when allowedRoles is empty', () => {
    mocks.user = {
      id: 1,
      username: 'johnsmith',
      role: 'USER',
    };

    mocks.isAuthenticated = true;

    renderProtectedRoute({
      initialRoute: '/protected',
      allowedRoles: [],
    });

    expect(
      screen.getByRole('heading', {
        name: 'Dashboard',
      }),
    ).toBeInTheDocument();

    expect(screen.getByTestId('location')).toHaveTextContent(ROUTES.HOME);
  });

  it('redirects users with a missing role when roles are restricted', () => {
    mocks.user = {
      id: 1,
      username: 'johnsmith',
    };

    mocks.isAuthenticated = true;

    renderProtectedRoute({
      initialRoute: '/protected',
      allowedRoles: ['ADMIN'],
    });

    expect(
      screen.getByRole('heading', {
        name: 'Dashboard',
      }),
    ).toBeInTheDocument();
  });
});
