import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';

import userEvent from '@testing-library/user-event';

import { MemoryRouter, Routes, Route, Outlet } from 'react-router-dom';

import Settings from './Settings';

import userService from '../services/userService';

import { ERROR_MESSAGES } from '../constants/messageConstants.js';

import { VALIDATION } from '../constants/validationConstants';

import { THEMES } from '../constants/appConstants';

const mockUser = {
  id: 1,
  username: 'johndoe',
  email: 'john@example.com',
  firstName: 'John',
  lastName: 'Doe',
  bio: 'Software developer',
  dateOfBirth: '1995-05-15',
  createdAt: '2024-01-01T10:00:00Z',
  profilePictureAvailable: false,
};

const mockUpdateProfile = vi.fn();
const mockRefreshUser = vi.fn();
const mockSetDarkMode = vi.fn();

let mockDarkMode = false;

vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({
    user: mockUser,
    updateProfile: mockUpdateProfile,
    refreshUser: mockRefreshUser,
  }),
}));

vi.mock('../services/userService', () => ({
  default: {
    uploadProfilePicture: vi.fn(),
    deleteProfilePicture: vi.fn(),
  },
}));

function SettingsOutlet() {
  return (
    <Outlet
      context={{
        darkMode: mockDarkMode,
        setDarkMode: mockSetDarkMode,
      }}
    />
  );
}

function renderSettings() {
  return render(
    <MemoryRouter initialEntries={['/settings']}>
      <Routes>
        <Route element={<SettingsOutlet />}>
          <Route path="/settings" element={<Settings />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe('Settings page', () => {
  beforeEach(() => {
    document.title = 'Test';

    mockDarkMode = false;

    mockUpdateProfile.mockReset();
    mockRefreshUser.mockReset();
    mockSetDarkMode.mockReset();

    mockUpdateProfile.mockResolvedValue({});
    mockRefreshUser.mockResolvedValue({});

    userService.uploadProfilePicture.mockReset();
    userService.deleteProfilePicture.mockReset();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  describe('Page rendering', () => {
    it('renders the Settings heading', () => {
      renderSettings();

      expect(
        screen.getByRole('heading', {
          level: 1,
          name: 'Settings',
        }),
      ).toBeInTheDocument();
    });

    it('renders the personalization label', () => {
      renderSettings();

      expect(screen.getByText('PERSONALIZATION')).toBeInTheDocument();
    });

    it('renders the page description', () => {
      renderSettings();

      expect(
        screen.getByText('Manage your account and customize your Connectly experience.'),
      ).toBeInTheDocument();
    });

    it('sets the correct document title', () => {
      renderSettings();

      expect(document.title).toBe('Settings | Connectly');
    });
  });

  describe('Profile information', () => {
    it('renders the profile information section', () => {
      renderSettings();

      expect(
        screen.getByRole('heading', {
          name: 'Profile information',
        }),
      ).toBeInTheDocument();

      expect(screen.getByText('Update your personal information.')).toBeInTheDocument();
    });

    it('initializes the form with the current user information', () => {
      renderSettings();

      expect(screen.getByLabelText('First name')).toHaveValue('John');
      expect(screen.getByLabelText('Last name')).toHaveValue('Doe');
      expect(screen.getByLabelText('Bio')).toHaveValue('Software developer');
      expect(screen.getByLabelText('Date of birth')).toHaveValue('1995-05-15');
    });

    it('renders the profile picture placeholder when no picture exists', () => {
      renderSettings();

      expect(screen.getByText('J')).toBeInTheDocument();
    });

    it('allows the user to edit profile information', async () => {
      const user = userEvent.setup();

      renderSettings();

      const firstNameInput = screen.getByLabelText('First name');

      await user.clear(firstNameInput);
      await user.type(firstNameInput, 'Jane');

      expect(firstNameInput).toHaveValue('Jane');
    });

    it('updates the bio character counter when typing', async () => {
      const user = userEvent.setup();

      renderSettings();

      const bioInput = screen.getByLabelText('Bio');

      await user.clear(bioInput);
      await user.type(bioInput, 'Hello Connectly');

      expect(screen.getByText(`15/${VALIDATION.BIO.MAX_LENGTH} characters`)).toBeInTheDocument();
    });
  });

  describe('Profile validation', () => {
    it('shows an error when the first name is empty', async () => {
      renderSettings();

      const firstNameInput = screen.getByLabelText('First name');

      fireEvent.change(firstNameInput, {
        target: { value: '   ' },
      });

      fireEvent.submit(
        screen
          .getByRole('button', {
            name: 'Save profile changes',
          })
          .closest('form'),
      );

      expect(await screen.findByRole('alert')).toHaveTextContent(
        ERROR_MESSAGES.FIRST_NAME_REQUIRED,
      );

      expect(mockUpdateProfile).not.toHaveBeenCalled();
    });

    it('shows an error when the last name is empty', async () => {
      renderSettings();

      const lastNameInput = screen.getByLabelText('Last name');

      fireEvent.change(lastNameInput, {
        target: { value: '   ' },
      });

      fireEvent.submit(
        screen
          .getByRole('button', {
            name: 'Save profile changes',
          })
          .closest('form'),
      );

      expect(await screen.findByRole('alert')).toHaveTextContent(ERROR_MESSAGES.LAST_NAME_REQUIRED);

      expect(mockUpdateProfile).not.toHaveBeenCalled();
    });
  });

  describe('Profile updates', () => {
    it('saves the updated profile information', async () => {
      const user = userEvent.setup();

      renderSettings();

      await user.clear(screen.getByLabelText('First name'));
      await user.type(screen.getByLabelText('First name'), 'Jane');

      await user.clear(screen.getByLabelText('Last name'));
      await user.type(screen.getByLabelText('Last name'), 'Smith');

      await user.click(
        screen.getByRole('button', {
          name: 'Save profile changes',
        }),
      );

      await waitFor(() => {
        expect(mockUpdateProfile).toHaveBeenCalledWith({
          firstName: 'Jane',
          lastName: 'Smith',
          bio: 'Software developer',
          dateOfBirth: '1995-05-15',
        });
      });

      expect(await screen.findByRole('status')).toHaveTextContent('Profile updated successfully.');
    });

    it('trims whitespace from first and last names before saving', async () => {
      renderSettings();

      fireEvent.change(screen.getByLabelText('First name'), {
        target: { value: '  Jane  ' },
      });

      fireEvent.change(screen.getByLabelText('Last name'), {
        target: { value: '  Smith  ' },
      });

      fireEvent.submit(
        screen
          .getByRole('button', {
            name: 'Save profile changes',
          })
          .closest('form'),
      );

      await waitFor(() => {
        expect(mockUpdateProfile).toHaveBeenCalledWith(
          expect.objectContaining({
            firstName: 'Jane',
            lastName: 'Smith',
          }),
        );
      });
    });

    it('sends null when the date of birth is empty', async () => {
      renderSettings();

      fireEvent.change(screen.getByLabelText('Date of birth'), {
        target: { value: '' },
      });

      fireEvent.submit(
        screen
          .getByRole('button', {
            name: 'Save profile changes',
          })
          .closest('form'),
      );

      await waitFor(() => {
        expect(mockUpdateProfile).toHaveBeenCalledWith(
          expect.objectContaining({
            dateOfBirth: null,
          }),
        );
      });
    });

    it('displays an error when profile updating fails', async () => {
      mockUpdateProfile.mockRejectedValue(new Error('Profile update failed'));

      renderSettings();

      await userEvent.click(
        screen.getByRole('button', {
          name: 'Save profile changes',
        }),
      );

      expect(await screen.findByRole('alert')).toHaveTextContent('Profile update failed');
    });

    it('uses the backend error message when available', async () => {
      mockUpdateProfile.mockRejectedValue({
        response: {
          data: {
            message: 'Username already exists',
          },
        },
      });

      renderSettings();

      await userEvent.click(
        screen.getByRole('button', {
          name: 'Save profile changes',
        }),
      );

      expect(await screen.findByRole('alert')).toHaveTextContent('Username already exists');
    });
  });

  describe('Profile picture', () => {
    it('renders the profile picture upload control', () => {
      renderSettings();

      expect(screen.getByLabelText(/Choose profile picture/i)).toBeInTheDocument();
    });

    it('renders the supported image formats and size limit', () => {
      renderSettings();

      expect(screen.getByText('JPG, PNG or WebP · Maximum 5 MB')).toBeInTheDocument();
    });

    it('rejects unsupported image formats', async () => {
      renderSettings();

      const file = new File(['document'], 'document.pdf', {
        type: 'application/pdf',
      });

      fireEvent.change(document.getElementById('profilePicture'), {
        target: {
          files: [file],
        },
      });

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Please select a JPG, PNG or WebP image.',
      );

      expect(userService.uploadProfilePicture).not.toHaveBeenCalled();
    });

    it('rejects images larger than 5 MB', async () => {
      renderSettings();

      const file = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'large.png', {
        type: 'image/png',
      });

      fireEvent.change(document.getElementById('profilePicture'), {
        target: {
          files: [file],
        },
      });

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Image size must not exceed 5 MB.',
      );
    });

    it('rejects empty image files', async () => {
      renderSettings();

      const file = new File([], 'empty.png', {
        type: 'image/png',
      });

      fireEvent.change(document.getElementById('profilePicture'), {
        target: {
          files: [file],
        },
      });

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Image size must not exceed 5 MB.',
      );
    });
  });

  describe('Account information', () => {
    it('renders the account information section', () => {
      renderSettings();

      expect(
        screen.getByRole('heading', {
          name: 'Account information',
        }),
      ).toBeInTheDocument();
    });

    it('displays the username', () => {
      renderSettings();

      expect(screen.getByDisplayValue('johndoe')).toBeInTheDocument();
    });

    it('displays the email address', () => {
      renderSettings();

      expect(screen.getByDisplayValue('john@example.com')).toBeInTheDocument();
    });

    it('displays the member since date', () => {
      renderSettings();

      const expectedDate = new Date(mockUser.createdAt).toLocaleDateString();

      expect(screen.getByDisplayValue(expectedDate)).toBeInTheDocument();
    });

    it('renders account fields as read-only', () => {
      renderSettings();

      expect(screen.getByDisplayValue('johndoe')).toHaveAttribute('readonly');

      expect(screen.getByDisplayValue('john@example.com')).toHaveAttribute('readonly');
    });
  });

  describe('Appearance settings', () => {
    it('renders the Appearance section', () => {
      renderSettings();

      expect(
        screen.getByRole('heading', {
          name: 'Appearance',
        }),
      ).toBeInTheDocument();
    });

    it('renders the dark mode button when dark mode is disabled', () => {
      mockDarkMode = false;

      renderSettings();

      expect(
        screen.getByRole('button', {
          name: 'Dark mode',
        }),
      ).toBeInTheDocument();
    });

    it('renders the light mode button when dark mode is enabled', () => {
      mockDarkMode = true;

      renderSettings();

      expect(
        screen.getByRole('button', {
          name: 'Light mode',
        }),
      ).toBeInTheDocument();
    });

    it('calls setDarkMode when the theme button is clicked', async () => {
      const user = userEvent.setup();

      renderSettings();

      await user.click(
        screen.getByRole('button', {
          name: 'Dark mode',
        }),
      );

      expect(mockSetDarkMode).toHaveBeenCalledTimes(1);

      expect(mockSetDarkMode).toHaveBeenCalledWith(expect.any(Function));

      expect(mockSetDarkMode.mock.calls[0][0](false)).toBe(true);
    });

    it('displays the current light theme', () => {
      mockDarkMode = false;

      renderSettings();

      expect(screen.getByText('Current theme').parentElement).toHaveTextContent(THEMES.LIGHT);
    });

    it('displays the current dark theme', () => {
      mockDarkMode = true;

      renderSettings();

      expect(screen.getByText('Current theme').parentElement).toHaveTextContent(THEMES.DARK);
    });
  });
});
