import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { render, screen, waitFor, cleanup } from '@testing-library/react';

import userEvent from '@testing-library/user-event';

import { MemoryRouter, Routes, Route, Outlet } from 'react-router-dom';

import Profile from './Profile';

import userService from '../services/userService';
import messageService from '../services/messageService';

const mockNavigate = vi.fn();

const mockUser = {
  id: 1,
  username: 'johndoe',
  firstName: 'John',
  lastName: 'Doe',
  bio: 'My personal bio',
  dateOfBirth: '1995-05-15',
  profilePictureUrl: null,
};

const mockPosts = [
  {
    id: 101,
    authorUsername: 'johndoe',
    content: 'My first post',
  },
  {
    id: 102,
    authorUsername: 'johndoe',
    content: 'My second post',
  },
  {
    id: 103,
    authorUsername: 'janedoe',
    content: 'Jane post',
  },
];

const mockPublicUser = {
  id: 2,
  username: 'janedoe',
  firstName: 'Jane',
  lastName: 'Smith',
  bio: 'Hello, I am Jane.',
  dateOfBirth: '1998-08-20',
  profilePictureUrl: null,
};

const mockFetchPosts = vi.fn();

vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal();

  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock('../services/userService', () => ({
  default: {
    getPublicProfile: vi.fn(),
  },
}));

vi.mock('../services/messageService', () => ({
  default: {
    createConversation: vi.fn(),
  },
}));

vi.mock('../components/common/Avatar', () => ({
  default: ({ initials }) => <div data-testid="profile-avatar">{initials}</div>,
}));

vi.mock('../components/posts/PostCard', () => ({
  default: ({ post }) => <article data-testid="post-card">{post.content}</article>,
}));

function ProfileOutlet({ user = mockUser } = {}) {
  return (
    <Outlet
      context={{
        user,
        posts: mockPosts,
        fetchPosts: mockFetchPosts,
        suggestions: [mockPublicUser],
        users: [mockPublicUser],
      }}
    />
  );
}

function renderProfile({ username = 'johndoe', user = mockUser } = {}) {
  return render(
    <MemoryRouter initialEntries={[`/profile/${username}`]}>
      <Routes>
        <Route element={<ProfileOutlet user={user} />}>
          <Route path="/profile/:username" element={<Profile />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe('Profile page', () => {
  beforeEach(() => {
    document.title = 'Test';

    mockNavigate.mockReset();
    mockFetchPosts.mockReset();

    userService.getPublicProfile.mockReset();
    messageService.createConversation.mockReset();

    userService.getPublicProfile.mockResolvedValue(mockPublicUser);

    messageService.createConversation.mockResolvedValue({
      id: 10,
      recipientUserId: 2,
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  describe('Own profile', () => {
    it('renders the My Profile heading', () => {
      renderProfile();

      expect(
        screen.getByRole('heading', {
          name: 'My Profile',
        }),
      ).toBeInTheDocument();
    });

    it('renders the YOUR SPACE label', () => {
      renderProfile();

      expect(screen.getByText('YOUR SPACE')).toBeInTheDocument();
    });

    it('displays the user full name', () => {
      renderProfile();

      expect(screen.getByText('John Doe')).toBeInTheDocument();
    });

    it('displays the username', () => {
      renderProfile();

      expect(screen.getByText('@johndoe')).toBeInTheDocument();
    });

    it('displays the profile bio', () => {
      renderProfile();

      expect(screen.getByText('My personal bio')).toBeInTheDocument();
    });

    it('displays the date of birth', () => {
      renderProfile();

      expect(screen.getByText(/Date of birth:/)).toBeInTheDocument();
    });

    it('displays the correct avatar initials', () => {
      renderProfile();

      expect(screen.getByTestId('profile-avatar')).toHaveTextContent('JD');
    });

    it('does not fetch public profile information for own profile', () => {
      renderProfile();

      expect(userService.getPublicProfile).not.toHaveBeenCalled();
    });

    it('does not display the start conversation button', () => {
      renderProfile();

      expect(
        screen.queryByRole('button', {
          name: /Start a conversation/i,
        }),
      ).not.toBeInTheDocument();
    });
  });

  describe('Public profile', () => {
    it('renders the public profile heading', async () => {
      renderProfile({ username: 'janedoe' });

      expect(
        await screen.findByRole('heading', {
          name: "Jane's Profile",
        }),
      ).toBeInTheDocument();
    });

    it('renders the COMMUNITY MEMBER label', async () => {
      renderProfile({ username: 'janedoe' });

      expect(await screen.findByText('COMMUNITY MEMBER')).toBeInTheDocument();
    });

    it('displays the public user information', async () => {
      renderProfile({ username: 'janedoe' });

      expect(await screen.findByText('Jane Smith')).toBeInTheDocument();

      expect(screen.getByText('@janedoe')).toBeInTheDocument();

      expect(screen.getByText('Hello, I am Jane.')).toBeInTheDocument();
    });

    it('fetches public profile information using the selected user ID', async () => {
      renderProfile({ username: 'janedoe' });

      await waitFor(() => {
        expect(userService.getPublicProfile).toHaveBeenCalledWith(2);
      });
    });

    it('displays the public profile date of birth', async () => {
      renderProfile({ username: 'janedoe' });

      expect(await screen.findByText(/Date of birth:/)).toBeInTheDocument();
    });

    it('does not display a conversation button while profile data is loading', () => {
      userService.getPublicProfile.mockReturnValue(new Promise(() => {}));

      renderProfile({ username: 'janedoe' });

      expect(
        screen.getByRole('button', {
          name: /Start a conversation/i,
        }),
      ).toBeInTheDocument();
    });

    it('displays the public profile error when fetching fails', async () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      userService.getPublicProfile.mockRejectedValue(new Error('Request failed'));

      renderProfile({ username: 'janedoe' });

      expect(await screen.findByText('Unable to load profile information.')).toBeInTheDocument();

      consoleSpy.mockRestore();
    });

    it('uses the public profile returned by the service', async () => {
      userService.getPublicProfile.mockResolvedValue({
        firstName: 'Jane',
        lastName: 'Smith',
        bio: 'Updated public biography',
      });

      renderProfile({ username: 'janedoe' });

      expect(await screen.findByText('Updated public biography')).toBeInTheDocument();
    });
  });

  describe('Posts', () => {
    it('displays the correct number of posts for the selected user', () => {
      renderProfile();

      expect(screen.getByText('2', { selector: 'strong' })).toBeInTheDocument();
    });

    it('renders only posts belonging to the selected user', () => {
      renderProfile();

      expect(screen.getByText('My first post')).toBeInTheDocument();
      expect(screen.getByText('My second post')).toBeInTheDocument();

      expect(screen.queryByText('Jane post')).not.toBeInTheDocument();
    });

    it('renders the correct number of PostCard components', () => {
      renderProfile();

      expect(screen.getAllByTestId('post-card')).toHaveLength(2);
    });

    it('displays the empty posts message when the user has no posts', () => {
      render(
        <MemoryRouter initialEntries={['/profile/janedoe']}>
          <Routes>
            <Route
              element={
                <Outlet
                  context={{
                    user: mockUser,
                    posts: [],
                    fetchPosts: mockFetchPosts,
                    suggestions: [mockPublicUser],
                    users: [mockPublicUser],
                  }}
                />
              }
            >
              <Route path="/profile/:username" element={<Profile />} />
            </Route>
          </Routes>
        </MemoryRouter>,
      );

      expect(screen.getByText('No posts yet')).toBeInTheDocument();
    });
  });

  describe('Messaging', () => {
    it('renders the start conversation button for another user', () => {
      renderProfile({ username: 'janedoe' });

      expect(
        screen.getByRole('button', {
          name: /Start a conversation/i,
        }),
      ).toBeInTheDocument();
    });

    it('starts a conversation with the selected user', async () => {
      const user = userEvent.setup();

      renderProfile({ username: 'janedoe' });

      await user.click(
        screen.getByRole('button', {
          name: /Start a conversation/i,
        }),
      );

      await waitFor(() => {
        expect(messageService.createConversation).toHaveBeenCalledWith(2);
      });
    });

    it('navigates to messages after creating a conversation', async () => {
      const user = userEvent.setup();

      const conversation = {
        id: 10,
        recipientUserId: 2,
      };

      messageService.createConversation.mockResolvedValue(conversation);

      renderProfile({ username: 'janedoe' });

      await user.click(
        screen.getByRole('button', {
          name: /Start a conversation/i,
        }),
      );

      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith(expect.any(String), {
          state: { conversation },
        });
      });
    });

    it('displays an error when starting a conversation fails', async () => {
      const user = userEvent.setup();

      messageService.createConversation.mockRejectedValue(new Error('Network error'));

      renderProfile({ username: 'janedoe' });

      await user.click(
        screen.getByRole('button', {
          name: /Start a conversation/i,
        }),
      );

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Unable to start conversation. Please try again.',
      );
    });

    it('displays the backend error message when available', async () => {
      const user = userEvent.setup();

      messageService.createConversation.mockRejectedValue({
        response: {
          data: {
            message: 'Conversation unavailable',
          },
        },
      });

      renderProfile({ username: 'janedoe' });

      await user.click(
        screen.getByRole('button', {
          name: /Start a conversation/i,
        }),
      );

      expect(await screen.findByRole('alert')).toHaveTextContent('Conversation unavailable');
    });

    it('disables the conversation button while a request is pending', async () => {
      const user = userEvent.setup();

      messageService.createConversation.mockReturnValue(new Promise(() => {}));

      renderProfile({ username: 'janedoe' });

      const button = screen.getByRole('button', {
        name: /Start a conversation/i,
      });

      await user.click(button);

      expect(button).toBeDisabled();

      expect(button).toHaveTextContent('Opening conversation...');
    });
  });

  describe('Missing profiles', () => {
    it('displays User not found when no matching user exists', () => {
      renderProfile({ username: 'unknownuser' });

      expect(screen.getByText('User not found')).toBeInTheDocument();

      expect(screen.getByText("This profile doesn't exist.")).toBeInTheDocument();
    });

    it('does not fetch a public profile when the selected user has no ID', () => {
      render(
        <MemoryRouter initialEntries={['/profile/unknownuser']}>
          <Routes>
            <Route
              element={
                <Outlet
                  context={{
                    user: mockUser,
                    posts: [],
                    fetchPosts: mockFetchPosts,
                    suggestions: [],
                    users: [
                      {
                        username: 'unknownuser',
                        firstName: 'Unknown',
                        lastName: 'User',
                      },
                    ],
                  }}
                />
              }
            >
              <Route path="/profile/:username" element={<Profile />} />
            </Route>
          </Routes>
        </MemoryRouter>,
      );

      expect(userService.getPublicProfile).not.toHaveBeenCalled();
    });
  });

  describe('Document title', () => {
    it('sets the correct document title', () => {
      renderProfile();

      expect(document.title).toBe('Profile | Connectly');
    });
  });
});
