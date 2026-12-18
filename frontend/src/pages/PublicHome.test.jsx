import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import PublicHome from './PublicHome';

import postService from '../services/postService';
import { useTheme } from '../hooks/useTheme';

// Mock navigation
const { mockNavigate } = vi.hoisted(() => ({
  mockNavigate: vi.fn(),
}));

vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal();

  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

// Mock services
vi.mock('../services/postService', () => ({
  default: {
    getAllPosts: vi.fn(),
  },
}));

// Mock theme
vi.mock('../hooks/useTheme', () => ({
  useTheme: vi.fn(),
}));

// Mock post card
vi.mock('../components/posts/UnauthenticatedPostCard', () => ({
  default: ({ post }) => (
    <div data-testid="public-post-card" data-post-id={post.id}>
      {post.content}
    </div>
  ),
}));

// Mock login modal
vi.mock('../components/modals/LoginRequiredModal', () => ({
  default: ({ isOpen, action, onClose, onLogin, onRegister }) =>
    isOpen ? (
      <div data-testid="login-required-modal">
        <p>Login required to {action}</p>

        <button onClick={onClose}>Close modal</button>
        <button onClick={onLogin}>Modal login</button>
        <button onClick={onRegister}>Modal register</button>
      </div>
    ) : null,
}));

import { ROUTES } from '../constants/routeConstants';

const mockPosts = [
  {
    id: 1,
    content: 'First public post',
  },
  {
    id: 2,
    content: 'Second public post',
  },
];

function renderPublicHome() {
  return render(
    <MemoryRouter>
      <PublicHome />
    </MemoryRouter>,
  );
}

describe('PublicHome page', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    useTheme.mockReturnValue({
      darkMode: false,
      setDarkMode: vi.fn(),
    });

    postService.getAllPosts.mockResolvedValue(mockPosts);
  });

  describe('Initial rendering', () => {
    it('renders the Connectly branding', async () => {
      renderPublicHome();

      expect(screen.getAllByText('Connectly').length).toBeGreaterThan(0);

      await waitFor(() => {
        expect(postService.getAllPosts).toHaveBeenCalledTimes(1);
      });
    });

    it('renders the welcome heading', () => {
      renderPublicHome();

      expect(
        screen.getByRole('heading', {
          name: /discover.*connect.*share/i,
        }),
      ).toBeInTheDocument();
    });

    it('renders the community feed heading', () => {
      renderPublicHome();

      expect(
        screen.getByRole('heading', {
          name: 'Community Feed',
        }),
      ).toBeInTheDocument();
    });

    it('renders the welcome description', () => {
      renderPublicHome();

      expect(screen.getByText(/explore what people are sharing/i)).toBeInTheDocument();
    });
  });

  describe('Theme rendering', () => {
    it('uses the light theme by default', () => {
      const { container } = renderPublicHome();

      expect(container.querySelector('.public-home-shell')).toHaveClass('light-theme');
    });

    it('uses the dark theme when dark mode is enabled', () => {
      useTheme.mockReturnValue({
        darkMode: true,
        setDarkMode: vi.fn(),
      });

      const { container } = renderPublicHome();

      expect(container.querySelector('.public-home-shell')).toHaveClass('dark-theme');
    });

    it('calls setDarkMode when the theme toggle is clicked', () => {
      const setDarkMode = vi.fn();

      useTheme.mockReturnValue({
        darkMode: false,
        setDarkMode,
      });

      renderPublicHome();

      fireEvent.click(
        screen.getByRole('button', {
          name: /dark mode/i,
        }),
      );

      expect(setDarkMode).toHaveBeenCalledWith(true);
    });
  });
});

describe('Post fetching', () => {
  it('fetches posts when the component mounts', async () => {
    renderPublicHome();

    await waitFor(() => {
      expect(postService.getAllPosts).toHaveBeenCalledTimes(1);
    });
  });

  it('displays posts returned as an array', async () => {
    renderPublicHome();

    expect(await screen.findByText('First public post')).toBeInTheDocument();
    expect(screen.getByText('Second public post')).toBeInTheDocument();
  });

  it('renders the correct post IDs', async () => {
    renderPublicHome();

    await waitFor(() => {
      const cards = screen.getAllByTestId('public-post-card');

      expect(cards).toHaveLength(2);
      expect(cards[0]).toHaveAttribute('data-post-id', '1');
      expect(cards[1]).toHaveAttribute('data-post-id', '2');
    });
  });

  it('supports an object response containing posts', async () => {
    postService.getAllPosts.mockResolvedValue({
      posts: mockPosts,
    });

    renderPublicHome();

    expect(await screen.findByText('First public post')).toBeInTheDocument();
    expect(screen.getByText('Second public post')).toBeInTheDocument();
  });

  it('supports a response containing data.posts', async () => {
    postService.getAllPosts.mockResolvedValue({
      data: {
        posts: mockPosts,
      },
    });

    renderPublicHome();

    expect(await screen.findByText('First public post')).toBeInTheDocument();
  });

  it('supports a response containing data as an array', async () => {
    postService.getAllPosts.mockResolvedValue({
      data: mockPosts,
    });

    renderPublicHome();

    expect(await screen.findByText('First public post')).toBeInTheDocument();
  });

  it('handles an unexpected response format as an empty feed', async () => {
    postService.getAllPosts.mockResolvedValue({
      unexpected: true,
    });

    renderPublicHome();

    expect(await screen.findByText('Nothing here just yet!')).toBeInTheDocument();
  });

  it('handles null API responses as an empty feed', async () => {
    postService.getAllPosts.mockResolvedValue(null);

    renderPublicHome();

    expect(await screen.findByText('Nothing here just yet!')).toBeInTheDocument();
  });
});

describe('Loading state', () => {
  it('displays the loading indicator while fetching posts', () => {
    postService.getAllPosts.mockReturnValue(new Promise(() => {}));

    renderPublicHome();

    expect(screen.getByText('Loading community posts...')).toBeInTheDocument();
  });

  it('removes the loading indicator after fetching completes', async () => {
    postService.getAllPosts.mockResolvedValueOnce([]);

    renderPublicHome();

    await waitFor(() => {
      expect(screen.queryByText('Loading community posts...')).not.toBeInTheDocument();
    });

    expect(screen.getByText('Nothing here just yet!')).toBeInTheDocument();
  });

  it('removes the loading indicator after a failed request', async () => {
    postService.getAllPosts.mockRejectedValue(new Error('Network error'));

    renderPublicHome();

    expect(await screen.findByText('Unable to load posts. Please try again.')).toBeInTheDocument();

    expect(screen.queryByText('Loading community posts...')).not.toBeInTheDocument();
  });
});

describe('Empty feed', () => {
  it('displays the empty feed message when no posts exist', async () => {
    postService.getAllPosts.mockResolvedValue([]);

    renderPublicHome();

    expect(await screen.findByText('Nothing here just yet!')).toBeInTheDocument();
  });

  it('displays the community invitation', async () => {
    postService.getAllPosts.mockResolvedValue([]);

    renderPublicHome();

    expect(await screen.findByText(/join connectly and be among the first/i)).toBeInTheDocument();
  });

  it('displays the Join the community button', async () => {
    postService.getAllPosts.mockResolvedValue([]);

    renderPublicHome();

    expect(
      await screen.findByRole('button', {
        name: 'Join the community',
      }),
    ).toBeInTheDocument();
  });

  it('does not render post cards when the feed is empty', async () => {
    postService.getAllPosts.mockResolvedValue([]);

    renderPublicHome();

    await screen.findByText('Nothing here just yet!');

    expect(screen.queryByTestId('public-post-card')).not.toBeInTheDocument();
  });
});

describe('Error handling', () => {
  it('displays an error message when fetching posts fails', async () => {
    postService.getAllPosts.mockRejectedValue(new Error('Network error'));

    renderPublicHome();

    expect(await screen.findByText('Unable to load posts. Please try again.')).toBeInTheDocument();
  });

  it('displays a Try again button after a failed request', async () => {
    postService.getAllPosts.mockRejectedValue(new Error('Network error'));

    renderPublicHome();

    expect(
      await screen.findByRole('button', {
        name: 'Try again',
      }),
    ).toBeInTheDocument();
  });

  it('retries fetching posts when Try again is clicked', async () => {
    postService.getAllPosts
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce(mockPosts);

    renderPublicHome();

    const retryButton = await screen.findByRole('button', {
      name: 'Try again',
    });

    fireEvent.click(retryButton);

    expect(await screen.findByText('First public post')).toBeInTheDocument();

    expect(postService.getAllPosts).toHaveBeenCalledTimes(2);
  });

  it('clears the error message after a successful retry', async () => {
    postService.getAllPosts
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce(mockPosts);

    renderPublicHome();

    const retryButton = await screen.findByRole('button', {
      name: 'Try again',
    });

    fireEvent.click(retryButton);

    await screen.findByText('First public post');

    expect(screen.queryByText('Unable to load posts. Please try again.')).not.toBeInTheDocument();
  });
});

describe('Login-required modal', () => {
  it('opens the login modal when Create post is clicked', async () => {
    renderPublicHome();

    fireEvent.click(
      screen.getByRole('button', {
        name: '+ Create post',
      }),
    );

    expect(screen.getByTestId('login-required-modal')).toBeInTheDocument();

    expect(screen.getByText('Login required to create a post')).toBeInTheDocument();
  });

  it('closes the login modal when Close modal is clicked', () => {
    renderPublicHome();

    fireEvent.click(
      screen.getByRole('button', {
        name: '+ Create post',
      }),
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Close modal',
      }),
    );

    expect(screen.queryByTestId('login-required-modal')).not.toBeInTheDocument();
  });

  it('navigates to login from the modal', () => {
    renderPublicHome();

    fireEvent.click(
      screen.getByRole('button', {
        name: '+ Create post',
      }),
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Modal login',
      }),
    );

    expect(mockNavigate).toHaveBeenCalledWith(ROUTES.LOGIN);

    expect(screen.queryByTestId('login-required-modal')).not.toBeInTheDocument();
  });

  it('navigates to registration from the modal', () => {
    renderPublicHome();

    fireEvent.click(
      screen.getByRole('button', {
        name: '+ Create post',
      }),
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Modal register',
      }),
    );

    expect(mockNavigate).toHaveBeenCalledWith(ROUTES.REGISTER);

    expect(screen.queryByTestId('login-required-modal')).not.toBeInTheDocument();
  });
});

describe('Navigation', () => {
  it('navigates to login when the sidebar login button is clicked', () => {
    renderPublicHome();

    fireEvent.click(
      screen.getByRole('button', {
        name: /already a member\? log in/i,
      }),
    );

    expect(mockNavigate).toHaveBeenCalledWith(ROUTES.LOGIN);
  });

  it('navigates to login when the mobile login button is clicked', () => {
    renderPublicHome();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Log in',
      }),
    );

    expect(mockNavigate).toHaveBeenCalledWith(ROUTES.LOGIN);
  });

  it('navigates to registration when Join Connectly is clicked', () => {
    renderPublicHome();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Join Connectly',
      }),
    );

    expect(mockNavigate).toHaveBeenCalledWith(ROUTES.REGISTER);
  });

  it('navigates to registration when Sign up for free is clicked', () => {
    renderPublicHome();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Sign up for free',
      }),
    );

    expect(mockNavigate).toHaveBeenCalledWith(ROUTES.REGISTER);
  });

  it('navigates to registration from the public feed CTA', () => {
    renderPublicHome();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Create your free account',
      }),
    );

    expect(mockNavigate).toHaveBeenCalledWith(ROUTES.REGISTER);
  });

  it('navigates to registration from the empty feed CTA', async () => {
    postService.getAllPosts.mockResolvedValue([]);

    renderPublicHome();

    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Join the community',
      }),
    );

    expect(mockNavigate).toHaveBeenCalledWith(ROUTES.REGISTER);
  });
});

describe('Public page content', () => {
  it('renders the public sidebar navigation', () => {
    renderPublicHome();

    expect(
      screen.getByRole('link', {
        name: /explore posts/i,
      }),
    ).toHaveAttribute('href', '#feed');

    expect(
      screen.getByRole('link', {
        name: /about us/i,
      }),
    ).toHaveAttribute('href', '#about');
  });

  it('renders the community features section', () => {
    renderPublicHome();

    expect(
      screen.getByRole('heading', {
        name: 'What you can do on Connectly',
      }),
    ).toBeInTheDocument();

    expect(screen.getByText('Share moments')).toBeInTheDocument();
    expect(screen.getByText('Discover people')).toBeInTheDocument();
    expect(screen.getByText('Build connections')).toBeInTheDocument();
  });

  it('renders the public join card', () => {
    renderPublicHome();

    expect(
      screen.getByRole('heading', {
        name: /be part of something beautiful/i,
      }),
    ).toBeInTheDocument();
  });

  it('renders the public feed call to action', () => {
    renderPublicHome();

    expect(
      screen.getByRole('heading', {
        name: "There's more to Connectly!",
      }),
    ).toBeInTheDocument();
  });

  it('renders the footer copyright information', () => {
    renderPublicHome();

    expect(screen.getByText(/connectly ©/i)).toBeInTheDocument();
  });

  it('renders the footer navigation links', () => {
    renderPublicHome();

    expect(screen.getByRole('link', { name: 'About' })).toHaveAttribute('href', ROUTES.ABOUT);

    expect(screen.getByRole('link', { name: 'Help' })).toHaveAttribute('href', ROUTES.HELP);

    expect(screen.getByRole('link', { name: 'Privacy' })).toHaveAttribute('href', ROUTES.PRIVACY);

    expect(screen.getByRole('link', { name: 'Terms' })).toHaveAttribute('href', ROUTES.TERMS);
  });
});

describe('Component cleanup', () => {
  it('does not update state after unmounting during initial fetch', async () => {
    let resolveRequest;

    postService.getAllPosts.mockReturnValue(
      new Promise((resolve) => {
        resolveRequest = resolve;
      }),
    );

    const { unmount } = renderPublicHome();

    unmount();

    resolveRequest(mockPosts);

    await waitFor(() => {
      expect(postService.getAllPosts).toHaveBeenCalledTimes(1);
    });
  });
});
