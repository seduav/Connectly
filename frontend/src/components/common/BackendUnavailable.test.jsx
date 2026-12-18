import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import BackendUnavailable from './BackendUnavailable';

import { useTheme } from '../../hooks/useTheme.js';
import { useBackend } from '../../hooks/useBackend.js';

vi.mock('../../hooks/useTheme.js', () => ({
  useTheme: vi.fn(),
}));

vi.mock('../../hooks/useBackend.js', () => ({
  useBackend: vi.fn(),
}));

describe('BackendUnavailable component', () => {
  const mockSetDarkMode = vi.fn();
  const mockCheckBackend = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();

    useTheme.mockReturnValue({
      darkMode: false,
      setDarkMode: mockSetDarkMode,
    });

    useBackend.mockReturnValue({
      checkBackend: mockCheckBackend,
    });
  });

  describe('Initial rendering', () => {
    it('renders the unavailable heading', () => {
      render(<BackendUnavailable />);

      expect(
        screen.getByRole('heading', {
          name: "We'll be back shortly",
        }),
      ).toBeInTheDocument();
    });

    it('renders the server unavailable explanation', () => {
      render(<BackendUnavailable />);

      expect(screen.getByText(/servers are currently offline or restarting/i)).toBeInTheDocument();
    });

    it('renders the automatic connection checking message', () => {
      render(<BackendUnavailable />);

      expect(screen.getByText(/checking the connection automatically/i)).toBeInTheDocument();
    });

    it('renders the connection status', () => {
      render(<BackendUnavailable />);

      expect(screen.getByText('Waiting for server connection...')).toBeInTheDocument();
    });

    it('renders the Connectly footer', () => {
      render(<BackendUnavailable />);

      expect(screen.getByText('Connectly')).toBeInTheDocument();
    });

    it('renders the retry button', () => {
      render(<BackendUnavailable />);

      expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    });
  });

  describe('Theme styling', () => {
    it('applies the light theme when dark mode is disabled', () => {
      const { container } = render(<BackendUnavailable />);

      expect(container.firstChild).toHaveClass('light-theme');
      expect(container.firstChild).not.toHaveClass('dark-theme');
    });

    it('applies the dark theme when dark mode is enabled', () => {
      useTheme.mockReturnValue({
        darkMode: true,
        setDarkMode: mockSetDarkMode,
      });

      const { container } = render(<BackendUnavailable />);

      expect(container.firstChild).toHaveClass('dark-theme');
      expect(container.firstChild).not.toHaveClass('light-theme');
    });
  });

  describe('Theme toggle', () => {
    it('displays the dark theme toggle label in light mode', () => {
      render(<BackendUnavailable />);

      expect(
        screen.getByRole('button', {
          name: 'Switch to dark theme',
        }),
      ).toBeInTheDocument();
    });

    it('displays the light theme toggle label in dark mode', () => {
      useTheme.mockReturnValue({
        darkMode: true,
        setDarkMode: mockSetDarkMode,
      });

      render(<BackendUnavailable />);

      expect(
        screen.getByRole('button', {
          name: 'Switch to light theme',
        }),
      ).toBeInTheDocument();
    });

    it('calls setDarkMode with a toggle function when clicked', () => {
      render(<BackendUnavailable />);

      fireEvent.click(
        screen.getByRole('button', {
          name: 'Switch to dark theme',
        }),
      );

      expect(mockSetDarkMode).toHaveBeenCalledTimes(1);
      expect(mockSetDarkMode).toHaveBeenCalledWith(expect.any(Function));
    });

    it('toggles dark mode to true when currently false', () => {
      render(<BackendUnavailable />);

      fireEvent.click(
        screen.getByRole('button', {
          name: 'Switch to dark theme',
        }),
      );

      const updater = mockSetDarkMode.mock.calls[0][0];

      expect(updater(false)).toBe(true);
    });

    it('toggles dark mode to false when currently true', () => {
      useTheme.mockReturnValue({
        darkMode: true,
        setDarkMode: mockSetDarkMode,
      });

      render(<BackendUnavailable />);

      fireEvent.click(
        screen.getByRole('button', {
          name: 'Switch to light theme',
        }),
      );

      const updater = mockSetDarkMode.mock.calls[0][0];

      expect(updater(true)).toBe(false);
    });
  });

  describe('Backend retry', () => {
    it('calls checkBackend when Try again is clicked', () => {
      render(<BackendUnavailable />);

      fireEvent.click(screen.getByRole('button', { name: 'Try again' }));

      expect(mockCheckBackend).toHaveBeenCalledTimes(1);
    });
  });
});
