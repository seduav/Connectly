import { describe, it, expect, beforeEach } from 'vitest';

import { render, screen, act, waitFor } from '@testing-library/react';

import { ThemeProvider } from './ThemeProvider';
import { useTheme } from '../hooks/useTheme';

import { STORAGE_KEYS } from '../constants/storageConstants';
import { THEMES } from '../constants/appConstants';

function ThemeConsumer() {
  const { darkMode, setDarkMode } = useTheme();

  return (
    <div>
      <span data-testid="dark-mode">{String(darkMode)}</span>

      <button onClick={() => setDarkMode(true)}>Enable dark mode</button>

      <button onClick={() => setDarkMode(false)}>Enable light mode</button>

      <button onClick={() => setDarkMode((current) => !current)}>Toggle theme</button>
    </div>
  );
}

function renderThemeProvider() {
  return render(
    <ThemeProvider>
      <ThemeConsumer />
    </ThemeProvider>,
  );
}

describe('ThemeProvider', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  // Initial state

  it('initializes with light mode when no theme is stored', () => {
    renderThemeProvider();

    expect(screen.getByTestId('dark-mode')).toHaveTextContent('false');
  });

  it('initializes with dark mode when dark theme is stored', () => {
    localStorage.setItem(STORAGE_KEYS.THEME, THEMES.DARK);

    renderThemeProvider();

    expect(screen.getByTestId('dark-mode')).toHaveTextContent('true');
  });

  it('initializes with light mode when light theme is stored', () => {
    localStorage.setItem(STORAGE_KEYS.THEME, THEMES.LIGHT);

    renderThemeProvider();

    expect(screen.getByTestId('dark-mode')).toHaveTextContent('false');
  });

  it('initializes with light mode when an invalid theme is stored', () => {
    localStorage.setItem(STORAGE_KEYS.THEME, 'invalid-theme');

    renderThemeProvider();

    expect(screen.getByTestId('dark-mode')).toHaveTextContent('false');
  });

  // Theme changes

  it('enables dark mode', async () => {
    renderThemeProvider();

    await act(async () => {
      screen
        .getByRole('button', {
          name: 'Enable dark mode',
        })
        .click();
    });

    expect(screen.getByTestId('dark-mode')).toHaveTextContent('true');
  });

  it('enables light mode', async () => {
    localStorage.setItem(STORAGE_KEYS.THEME, THEMES.DARK);

    renderThemeProvider();

    await act(async () => {
      screen
        .getByRole('button', {
          name: 'Enable light mode',
        })
        .click();
    });

    expect(screen.getByTestId('dark-mode')).toHaveTextContent('false');
  });

  it('toggles between dark and light mode', async () => {
    renderThemeProvider();

    const toggleButton = screen.getByRole('button', {
      name: 'Toggle theme',
    });

    await act(async () => {
      toggleButton.click();
    });

    expect(screen.getByTestId('dark-mode')).toHaveTextContent('true');

    await act(async () => {
      toggleButton.click();
    });

    expect(screen.getByTestId('dark-mode')).toHaveTextContent('false');
  });

  // localStorage persistence

  it('saves light mode to localStorage on initialization', async () => {
    renderThemeProvider();

    await waitFor(() => {
      expect(localStorage.getItem(STORAGE_KEYS.THEME)).toBe(THEMES.LIGHT);
    });
  });

  it('saves dark mode to localStorage', async () => {
    renderThemeProvider();

    await act(async () => {
      screen
        .getByRole('button', {
          name: 'Enable dark mode',
        })
        .click();
    });

    await waitFor(() => {
      expect(localStorage.getItem(STORAGE_KEYS.THEME)).toBe(THEMES.DARK);
    });
  });

  it('updates localStorage when switching back to light mode', async () => {
    localStorage.setItem(STORAGE_KEYS.THEME, THEMES.DARK);

    renderThemeProvider();

    await act(async () => {
      screen
        .getByRole('button', {
          name: 'Enable light mode',
        })
        .click();
    });

    await waitFor(() => {
      expect(localStorage.getItem(STORAGE_KEYS.THEME)).toBe(THEMES.LIGHT);
    });
  });

  // Context

  it('provides darkMode and setDarkMode through context', () => {
    renderThemeProvider();

    expect(screen.getByTestId('dark-mode')).toBeInTheDocument();

    expect(screen.getByRole('button', { name: 'Enable dark mode' })).toBeInTheDocument();
  });
});
