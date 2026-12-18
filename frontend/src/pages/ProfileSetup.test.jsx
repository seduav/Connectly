import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

import ProfileSetup from './ProfileSetup';

import userService from '../services/userService';

const mockNavigate = vi.fn();
const mockUpdateProfile = vi.fn();
const mockSetDarkMode = vi.fn();

let mockUser = {
  firstName: 'John',
  lastName: 'Doe',
};

let mockDarkMode = false;

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');

  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({
    user: mockUser,
    updateProfile: mockUpdateProfile,
  }),
}));

vi.mock('../hooks/useTheme', () => ({
  useTheme: () => ({
    darkMode: mockDarkMode,
    setDarkMode: mockSetDarkMode,
  }),
}));

vi.mock('../services/userService', () => ({
  default: {
    getMyProfile: vi.fn(),
    uploadProfilePicture: vi.fn(),
  },
}));

function renderProfileSetup() {
  return render(
    <MemoryRouter>
      <ProfileSetup />
    </MemoryRouter>,
  );
}

const mockProfile = {
  firstName: 'John',
  lastName: 'Doe',
  bio: 'Hello, I am John!',
  dateOfBirth: '1995-05-15',
};

describe('ProfileSetup page', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mockUser = {
      firstName: 'John',
      lastName: 'Doe',
    };

    mockDarkMode = false;

    userService.getMyProfile.mockResolvedValue(mockProfile);
    userService.uploadProfilePicture.mockResolvedValue({});
    mockUpdateProfile.mockResolvedValue({});
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  describe('Initial rendering', () => {
    it('renders the profile setup heading', async () => {
      renderProfileSetup();

      expect(
        screen.getByRole('heading', {
          name: /make yourself at home/i,
        }),
      ).toBeInTheDocument();
    });

    it('renders the Connectly branding', () => {
      renderProfileSetup();

      expect(screen.getByText('connectly')).toBeInTheDocument();
    });

    it('renders the profile picture upload control', () => {
      renderProfileSetup();

      expect(screen.getByLabelText(/choose profile picture/i)).toBeInTheDocument();
    });

    it('renders the bio textarea', () => {
      renderProfileSetup();

      expect(screen.getByLabelText(/about you/i)).toBeInTheDocument();
    });

    it('renders the Save and continue button', () => {
      renderProfileSetup();

      expect(
        screen.getByRole('button', {
          name: /save and continue/i,
        }),
      ).toBeInTheDocument();
    });

    it('renders the Skip for now button', () => {
      renderProfileSetup();

      expect(
        screen.getByRole('button', {
          name: /skip for now/i,
        }),
      ).toBeInTheDocument();
    });

    it('sets the correct document title', () => {
      renderProfileSetup();

      expect(document.title).toBe('Complete Your Profile | Connectly');
    });

    it('displays the profile setup progress', () => {
      renderProfileSetup();

      expect(screen.getByText('STEP 2 OF 2')).toBeInTheDocument();
    });

    it('displays the profile picture placeholder initially', () => {
      renderProfileSetup();

      expect(screen.getByText('👤')).toBeInTheDocument();
    });
  });

  describe('Profile loading', () => {
    it('loads the existing profile information', async () => {
      renderProfileSetup();

      await waitFor(() => {
        expect(userService.getMyProfile).toHaveBeenCalledTimes(1);
      });

      expect(await screen.findByDisplayValue('Hello, I am John!')).toBeInTheDocument();
    });

    it('uses user information when profile names are missing', async () => {
      userService.getMyProfile.mockResolvedValue({
        firstName: '',
        lastName: '',
        bio: '',
        dateOfBirth: null,
      });

      renderProfileSetup();

      await waitFor(() => {
        expect(screen.getByText('J')).toBeInTheDocument();
      });
    });

    it('uses empty values when profile data is missing', async () => {
      userService.getMyProfile.mockResolvedValue({});

      renderProfileSetup();

      await waitFor(() => {
        expect(screen.getByLabelText(/about you/i)).toHaveValue('');
      });
    });

    it('displays an error when profile loading fails', async () => {
      userService.getMyProfile.mockRejectedValue(new Error('Network error'));

      renderProfileSetup();

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Unable to load your profile. Please try again.',
      );
    });

    it('displays the server error when profile loading fails', async () => {
      userService.getMyProfile.mockRejectedValue({
        response: {
          data: {
            message: 'Server unavailable',
          },
        },
      });

      renderProfileSetup();

      expect(await screen.findByRole('alert')).toHaveTextContent('Server unavailable');
    });

    it('disables the form while the profile is loading', () => {
      userService.getMyProfile.mockReturnValue(new Promise(() => {}));

      renderProfileSetup();

      expect(screen.getByRole('button', { name: /save and continue/i })).toBeDisabled();

      expect(screen.getByLabelText(/about you/i)).toBeDisabled();
    });
  });

  describe('Theme toggle', () => {
    it('renders the dark theme button when light mode is active', () => {
      mockDarkMode = false;

      renderProfileSetup();

      expect(
        screen.getByRole('button', {
          name: /switch to dark theme/i,
        }),
      ).toBeInTheDocument();
    });

    it('renders the light theme button when dark mode is active', () => {
      mockDarkMode = true;

      renderProfileSetup();

      expect(
        screen.getByRole('button', {
          name: /switch to light theme/i,
        }),
      ).toBeInTheDocument();
    });

    it('toggles the theme when clicked', async () => {
      const user = userEvent.setup();

      renderProfileSetup();

      await user.click(
        screen.getByRole('button', {
          name: /switch to dark theme/i,
        }),
      );

      expect(mockSetDarkMode).toHaveBeenCalledWith(expect.any(Function));
    });

    it('applies the dark theme class', () => {
      mockDarkMode = true;

      const { container } = renderProfileSetup();

      expect(container.querySelector('.profile-setup-page')).toHaveClass('dark-theme');
    });
  });

  describe('Bio field', () => {
    it('displays the loaded bio', async () => {
      renderProfileSetup();

      expect(await screen.findByDisplayValue('Hello, I am John!')).toBeInTheDocument();
    });

    it('updates the bio when the user types', async () => {
      const user = userEvent.setup();

      renderProfileSetup();

      const bioInput = await screen.findByLabelText(/about you/i);

      await user.clear(bioInput);
      await user.type(bioInput, 'My new biography');

      expect(bioInput).toHaveValue('My new biography');
    });

    it('updates the bio character counter', async () => {
      const user = userEvent.setup();

      renderProfileSetup();

      const bioInput = await screen.findByLabelText(/about you/i);

      await user.clear(bioInput);
      await user.type(bioInput, 'Hello');

      expect(screen.getByText('5/500 characters')).toBeInTheDocument();
    });

    it('limits the bio to 500 characters', () => {
      renderProfileSetup();

      expect(screen.getByLabelText(/about you/i)).toHaveAttribute('maxLength', '500');
    });
  });

  describe('Profile picture upload', () => {
    beforeEach(() => {
      vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test-profile-image');

      vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    });

    it('accepts a valid JPEG image', async () => {
      const user = userEvent.setup();

      renderProfileSetup();

      const file = new File(['image'], 'profile.jpg', {
        type: 'image/jpeg',
      });

      await user.upload(screen.getByLabelText(/choose profile picture/i), file);

      expect(screen.getByAltText('Profile preview')).toHaveAttribute(
        'src',
        'blob:test-profile-image',
      );
    });

    it('accepts a valid PNG image', async () => {
      const user = userEvent.setup();

      renderProfileSetup();

      const file = new File(['image'], 'profile.png', {
        type: 'image/png',
      });

      await user.upload(screen.getByLabelText(/choose profile picture/i), file);

      expect(screen.getByAltText('Profile preview')).toBeInTheDocument();
    });

    it('accepts a valid WebP image', async () => {
      const user = userEvent.setup();

      renderProfileSetup();

      const file = new File(['image'], 'profile.webp', {
        type: 'image/webp',
      });

      await user.upload(screen.getByLabelText(/choose profile picture/i), file);

      expect(screen.getByAltText('Profile preview')).toBeInTheDocument();
    });

    it('rejects unsupported image formats', async () => {
      renderProfileSetup({
        profile: {
          firstName: 'John',
          lastName: 'Doe',
          bio: '',
          dateOfBirth: null,
        },
      });

      await waitFor(() => {
        expect(userService.getMyProfile).toHaveResolved();
      });

      const input = document.getElementById('profilePicture');

      expect(input).toBeInTheDocument();

      const file = new File(['test'], 'document.pdf', {
        type: 'application/pdf',
      });

      fireEvent.change(input, {
        target: { files: [file] },
      });

      expect(screen.getByRole('alert')).toHaveTextContent(
        'Please select a JPG, PNG or WebP image.',
      );

      expect(input.value).toBe('');
    });

    it('rejects images larger than 5 MB', async () => {
      const user = userEvent.setup();

      renderProfileSetup();

      const file = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'large.jpg', {
        type: 'image/jpeg',
      });

      await user.upload(screen.getByLabelText(/choose profile picture/i), file);

      expect(screen.getByRole('alert')).toHaveTextContent('Image size must not exceed 5 MB.');
    });

    it('rejects empty image files', async () => {
      const user = userEvent.setup();

      renderProfileSetup();

      const file = new File([], 'empty.jpg', {
        type: 'image/jpeg',
      });

      await user.upload(screen.getByLabelText(/choose profile picture/i), file);

      expect(screen.getByRole('alert')).toHaveTextContent('Image size must not exceed 5 MB.');
    });

    it('accepts an image exactly 5 MB in size', async () => {
      const user = userEvent.setup();

      renderProfileSetup();

      const file = new File([new Uint8Array(5 * 1024 * 1024)], 'profile.jpg', {
        type: 'image/jpeg',
      });

      await user.upload(screen.getByLabelText(/choose profile picture/i), file);

      expect(screen.getByAltText('Profile preview')).toBeInTheDocument();
    });

    it('displays the Remove picture button after uploading', async () => {
      const user = userEvent.setup();

      renderProfileSetup();

      const file = new File(['image'], 'profile.jpg', {
        type: 'image/jpeg',
      });

      await user.upload(screen.getByLabelText(/choose profile picture/i), file);

      expect(screen.getByRole('button', { name: /remove picture/i })).toBeInTheDocument();
    });

    it('removes the selected profile picture', async () => {
      const user = userEvent.setup();

      renderProfileSetup();

      const file = new File(['image'], 'profile.jpg', {
        type: 'image/jpeg',
      });

      await user.upload(screen.getByLabelText(/choose profile picture/i), file);

      await user.click(screen.getByRole('button', { name: /remove picture/i }));

      expect(screen.queryByAltText('Profile preview')).not.toBeInTheDocument();

      expect(screen.queryByRole('button', { name: /remove picture/i })).not.toBeInTheDocument();

      expect(screen.getByText('J')).toBeInTheDocument();
    });

    it('revokes the previous preview URL when another image is selected', async () => {
      const user = userEvent.setup();

      URL.createObjectURL
        .mockReturnValueOnce('blob:first-image')
        .mockReturnValueOnce('blob:second-image');

      renderProfileSetup();

      const uploadInput = screen.getByLabelText(/choose profile picture/i);

      const firstFile = new File(['first'], 'first.jpg', {
        type: 'image/jpeg',
      });

      const secondFile = new File(['second'], 'second.jpg', {
        type: 'image/jpeg',
      });

      await user.upload(uploadInput, firstFile);
      await user.upload(uploadInput, secondFile);

      expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:first-image');

      expect(screen.getByAltText('Profile preview')).toHaveAttribute('src', 'blob:second-image');
    });

    it('revokes the preview URL when the component unmounts', async () => {
      const user = userEvent.setup();

      const { unmount } = renderProfileSetup();

      const file = new File(['image'], 'profile.jpg', {
        type: 'image/jpeg',
      });

      await user.upload(screen.getByLabelText(/choose profile picture/i), file);

      unmount();

      expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:test-profile-image');
    });
  });

  describe('Form submission', () => {
    it('submits the profile bio successfully', async () => {
      const user = userEvent.setup();

      renderProfileSetup();

      const bioInput = await screen.findByLabelText(/about you/i);

      await user.clear(bioInput);
      await user.type(bioInput, 'My updated bio');

      await user.click(screen.getByRole('button', { name: /save and continue/i }));

      await waitFor(() => {
        expect(mockUpdateProfile).toHaveBeenCalledWith({
          firstName: 'John',
          lastName: 'Doe',
          bio: 'My updated bio',
          dateOfBirth: '1995-05-15',
        });
      });

      expect(mockNavigate).toHaveBeenCalledWith(expect.any(String), { replace: true });
    });

    it('trims whitespace from the bio before submitting', async () => {
      const user = userEvent.setup();

      renderProfileSetup();

      const bioInput = await screen.findByLabelText(/about you/i);

      await user.clear(bioInput);
      await user.type(bioInput, '  Hello Connectly  ');

      await user.click(screen.getByRole('button', { name: /save and continue/i }));

      await waitFor(() => {
        expect(mockUpdateProfile).toHaveBeenCalledWith(
          expect.objectContaining({
            bio: 'Hello Connectly',
          }),
        );
      });
    });

    it('does not update the profile when the bio is empty', async () => {
      const user = userEvent.setup();

      userService.getMyProfile.mockResolvedValue({
        firstName: 'John',
        lastName: 'Doe',
        bio: '',
        dateOfBirth: null,
      });

      renderProfileSetup();

      await waitFor(() => {
        expect(screen.getByLabelText(/about you/i)).toHaveValue('');
      });

      await user.click(screen.getByRole('button', { name: /save and continue/i }));

      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalled();
      });

      expect(mockUpdateProfile).not.toHaveBeenCalled();
    });

    it('uploads the selected profile picture', async () => {
      const user = userEvent.setup();

      vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test-image');

      vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

      renderProfileSetup();

      const file = new File(['image'], 'profile.jpg', {
        type: 'image/jpeg',
      });

      await user.upload(screen.getByLabelText(/choose profile picture/i), file);

      await user.click(screen.getByRole('button', { name: /save and continue/i }));

      await waitFor(() => {
        expect(userService.uploadProfilePicture).toHaveBeenCalledWith(file);
      });
    });

    it('displays an error when profile updating fails', async () => {
      const user = userEvent.setup();

      mockUpdateProfile.mockRejectedValue(new Error('Unable to update profile'));

      renderProfileSetup();

      await screen.findByDisplayValue('Hello, I am John!');

      await user.click(screen.getByRole('button', { name: /save and continue/i }));

      expect(await screen.findByRole('alert')).toHaveTextContent('Unable to update profile');

      expect(mockNavigate).not.toHaveBeenCalled();
    });

    it('displays the server error when profile updating fails', async () => {
      const user = userEvent.setup();

      mockUpdateProfile.mockRejectedValue({
        response: {
          data: {
            message: 'Profile update rejected',
          },
        },
      });

      renderProfileSetup();

      await screen.findByDisplayValue('Hello, I am John!');

      await user.click(screen.getByRole('button', { name: /save and continue/i }));

      expect(await screen.findByRole('alert')).toHaveTextContent('Profile update rejected');
    });

    it('displays an error when picture upload fails', async () => {
      const user = userEvent.setup();

      vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test-image');

      vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

      userService.uploadProfilePicture.mockRejectedValue(new Error('Picture upload failed'));

      renderProfileSetup();

      const file = new File(['image'], 'profile.jpg', {
        type: 'image/jpeg',
      });

      await user.upload(screen.getByLabelText(/choose profile picture/i), file);

      await user.click(screen.getByRole('button', { name: /save and continue/i }));

      expect(await screen.findByRole('alert')).toHaveTextContent('Picture upload failed');

      expect(mockNavigate).not.toHaveBeenCalled();
    });

    it('navigates to Home when Skip for now is clicked', async () => {
      const user = userEvent.setup();

      renderProfileSetup();

      await user.click(screen.getByRole('button', { name: /skip for now/i }));

      expect(mockNavigate).toHaveBeenCalledWith(expect.any(String), { replace: true });
    });

    it('disables the submit button while saving', async () => {
      const user = userEvent.setup();

      let resolveUpdate;

      mockUpdateProfile.mockImplementation(
        () =>
          new Promise((resolve) => {
            resolveUpdate = resolve;
          }),
      );

      renderProfileSetup();

      await screen.findByDisplayValue('Hello, I am John!');

      await user.click(screen.getByRole('button', { name: /save and continue/i }));

      expect(
        screen.getByRole('button', {
          name: /saving your profile/i,
        }),
      ).toBeDisabled();

      resolveUpdate({});

      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalled();
      });
    });
  });
});
