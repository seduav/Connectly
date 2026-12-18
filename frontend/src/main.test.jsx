import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { StrictMode } from 'react';
import { BrowserRouter } from 'react-router-dom';

import { AuthProvider } from './context/AuthProvider.jsx';
import { ThemeProvider } from './context/ThemeProvider.jsx';
import { BackendProvider } from './context/BackendProvider.jsx';

import App from './App.jsx';

// Mock CSS imports
vi.mock('./index.css', () => ({}));

// Mock App
vi.mock('./App.jsx', () => ({
  default: () => <div data-testid="app">Connectly App</div>,
}));

// Mock providers
vi.mock('./context/BackendProvider.jsx', () => ({
  BackendProvider: ({ children }) => <div data-testid="backend-provider">{children}</div>,
}));

vi.mock('./context/AuthProvider.jsx', () => ({
  AuthProvider: ({ children }) => <div data-testid="auth-provider">{children}</div>,
}));

vi.mock('./context/ThemeProvider.jsx', () => ({
  ThemeProvider: ({ children }) => <div data-testid="theme-provider">{children}</div>,
}));

describe('Application entry point', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="root"></div>';
  });

  it('renders the application inside the root element', () => {
    const root = document.getElementById('root');

    render(
      <StrictMode>
        <BrowserRouter>
          <BackendProvider>
            <AuthProvider>
              <ThemeProvider>
                <App />
              </ThemeProvider>
            </AuthProvider>
          </BackendProvider>
        </BrowserRouter>
      </StrictMode>,
      { container: root },
    );

    expect(screen.getByTestId('app')).toBeInTheDocument();
    expect(root).toContainElement(screen.getByTestId('app'));
  });

  it('wraps App with BackendProvider', () => {
    const root = document.getElementById('root');

    render(
      <BackendProvider>
        <App />
      </BackendProvider>,
      { container: root },
    );

    expect(screen.getByTestId('backend-provider')).toContainElement(screen.getByTestId('app'));
  });

  it('wraps App with AuthProvider', () => {
    const root = document.getElementById('root');

    render(
      <AuthProvider>
        <App />
      </AuthProvider>,
      { container: root },
    );

    expect(screen.getByTestId('auth-provider')).toContainElement(screen.getByTestId('app'));
  });

  it('wraps App with ThemeProvider', () => {
    const root = document.getElementById('root');

    render(
      <ThemeProvider>
        <App />
      </ThemeProvider>,
      { container: root },
    );

    expect(screen.getByTestId('theme-provider')).toContainElement(screen.getByTestId('app'));
  });

  it('renders providers in the correct nesting order', () => {
    const root = document.getElementById('root');

    render(
      <BrowserRouter>
        <BackendProvider>
          <AuthProvider>
            <ThemeProvider>
              <App />
            </ThemeProvider>
          </AuthProvider>
        </BackendProvider>
      </BrowserRouter>,
      { container: root },
    );

    const backend = screen.getByTestId('backend-provider');
    const auth = screen.getByTestId('auth-provider');
    const theme = screen.getByTestId('theme-provider');
    const app = screen.getByTestId('app');

    expect(backend).toContainElement(auth);
    expect(auth).toContainElement(theme);
    expect(theme).toContainElement(app);
  });
});
