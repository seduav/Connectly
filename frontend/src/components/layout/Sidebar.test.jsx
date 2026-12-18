import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import userEvent from '@testing-library/user-event';

import Sidebar from './Sidebar';

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');

  return {
    ...actual,
    useNavigate: vi.fn(),
  };
});

const mockNavigate = vi.fn();

function renderSidebar(props = {}) {
  const defaultProps = {
    user: {
      username: 'johndoe',
      firstName: 'John',
      lastName: 'Doe',
    },
    darkMode: false,
    setDarkMode: vi.fn(),
    onCreatePost: vi.fn(),
    onLogout: vi.fn(),
    unreadCount: 0,
  };

  return render(
    <MemoryRouter initialEntries={['/home']}>
      <Sidebar {...defaultProps} {...props} />
    </MemoryRouter>,
  );
}

describe('Sidebar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useNavigate.mockReturnValue(mockNavigate);
    vi.spyOn(window, 'confirm').mockReturnValue(true);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Rendering', () => {
    it('renders the Connectly brand', () => {
      renderSidebar();

      expect(screen.getByText('connectly')).toBeInTheDocument();
    });

    it('renders the user information', () => {
      renderSidebar();

      expect(screen.getByText('John Doe')).toBeInTheDocument();
      expect(screen.getByText('@johndoe')).toBeInTheDocument();
    });

    it('renders all navigation items', () => {
      renderSidebar();

      expect(screen.getByText('Home')).toBeInTheDocument();
      expect(screen.getByText('Explore')).toBeInTheDocument();
      expect(screen.getByText('Notifications')).toBeInTheDocument();
      expect(screen.getByText('Messages')).toBeInTheDocument();
      expect(screen.getByText('Profile')).toBeInTheDocument();
      expect(screen.getByText('Settings')).toBeInTheDocument();
      expect(screen.getByText('Create post')).toBeInTheDocument();
    });

    it('renders the logout button', () => {
      renderSidebar();

      expect(screen.getByRole('button', { name: /log out/i })).toBeInTheDocument();
    });

    it('renders the dark mode button when light mode is active', () => {
      renderSidebar({ darkMode: false });

      expect(screen.getByRole('button', { name: /dark mode/i })).toBeInTheDocument();
    });

    it('renders the light mode button when dark mode is active', () => {
      renderSidebar({ darkMode: true });

      expect(screen.getByRole('button', { name: /light mode/i })).toBeInTheDocument();
    });
  });

  describe('Navigation', () => {
    it('navigates to Home', () => {
      renderSidebar();

      fireEvent.click(screen.getByText('Home'));

      expect(mockNavigate).toHaveBeenCalledWith('/home');
    });

    it('navigates to Explore', () => {
      renderSidebar();

      fireEvent.click(screen.getByText('Explore'));

      expect(mockNavigate).toHaveBeenCalledWith('/home/explore');
    });

    it('navigates to Notifications', () => {
      renderSidebar();

      fireEvent.click(screen.getByText('Notifications'));

      expect(mockNavigate).toHaveBeenCalledWith('/home/notifications');
    });

    it('navigates to Messages', () => {
      renderSidebar();

      fireEvent.click(screen.getByText('Messages'));

      expect(mockNavigate).toHaveBeenCalledWith('/home/messages');
    });

    it('navigates to Profile', () => {
      renderSidebar();

      fireEvent.click(screen.getByText('Profile'));

      expect(mockNavigate).toHaveBeenCalledWith('/home/profile/johndoe');
    });

    it('navigates to Settings', () => {
      renderSidebar();

      fireEvent.click(screen.getByText('Settings'));

      expect(mockNavigate).toHaveBeenCalledWith('/home/settings');
    });

    it('navigates to the profile when clicking the sidebar user section', () => {
      renderSidebar();

      fireEvent.click(screen.getByText('@johndoe'));

      expect(mockNavigate).toHaveBeenCalledWith('/home/profile/johndoe');
    });
  });

  describe('Create post', () => {
    it('calls onCreatePost when Create post is clicked', () => {
      const onCreatePost = vi.fn();

      renderSidebar({ onCreatePost });

      fireEvent.click(screen.getByText('Create post'));

      expect(onCreatePost).toHaveBeenCalledTimes(1);
    });
  });

  describe('Theme toggle', () => {
    it('calls setDarkMode with the opposite theme', () => {
      const setDarkMode = vi.fn();

      renderSidebar({
        darkMode: false,
        setDarkMode,
      });

      fireEvent.click(screen.getByRole('button', { name: /dark mode/i }));

      expect(setDarkMode).toHaveBeenCalledWith(true);
    });

    it('switches from dark mode to light mode', () => {
      const setDarkMode = vi.fn();

      renderSidebar({
        darkMode: true,
        setDarkMode,
      });

      fireEvent.click(screen.getByRole('button', { name: /light mode/i }));

      expect(setDarkMode).toHaveBeenCalledWith(false);
    });
  });

  describe('Unread messages', () => {
    it('does not display unread badge when count is zero', () => {
      renderSidebar({ unreadCount: 0 });

      expect(screen.queryByText('0')).not.toBeInTheDocument();
    });

    it('displays the unread count', () => {
      renderSidebar({ unreadCount: 5 });

      expect(screen.getByText('5')).toBeInTheDocument();
    });

    it('displays 9+ when unread count exceeds nine', () => {
      renderSidebar({ unreadCount: 15 });

      expect(screen.getByText('9+')).toBeInTheDocument();
    });
  });

  describe('Active navigation', () => {
    it('marks Home as active on the home route', () => {
      renderSidebar();

      const homeButton = screen.getByText('Home').closest('button');

      expect(homeButton).toHaveClass('active');
    });
  });

  describe('Logout', () => {
    it('calls onLogout when logout is confirmed', async () => {
      const user = userEvent.setup();
      const onLogout = vi.fn();

      window.confirm = vi.fn(() => true);

      renderSidebar({ onLogout });

      await user.click(screen.getByRole('button', { name: /log out/i }));

      expect(window.confirm).toHaveBeenCalled();
      expect(onLogout).toHaveBeenCalledTimes(1);
    });

    it('does not call onLogout when logout is cancelled', async () => {
      const user = userEvent.setup();
      const onLogout = vi.fn();

      window.confirm.mockReturnValue(false);

      renderSidebar({ onLogout });

      await user.click(screen.getByRole('button', { name: /log out/i }));

      expect(window.confirm).toHaveBeenCalled();
      expect(onLogout).not.toHaveBeenCalled();
    });

    it('navigates to login after logout', async () => {
      const onLogout = vi.fn().mockResolvedValue(undefined);

      vi.spyOn(window, 'confirm').mockReturnValue(true);

      renderSidebar({ onLogout });

      fireEvent.click(screen.getByRole('button', { name: /log out/i }));

      await vi.waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith('/login', { replace: true });
      });
    });

    it('navigates to login even when logout fails', async () => {
      const onLogout = vi.fn().mockRejectedValue(new Error('Logout failed'));

      vi.spyOn(window, 'confirm').mockReturnValue(true);

      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      renderSidebar({ onLogout });

      fireEvent.click(screen.getByRole('button', { name: /log out/i }));

      await vi.waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith('/login', { replace: true });
      });

      consoleSpy.mockRestore();
    });
  });
});
