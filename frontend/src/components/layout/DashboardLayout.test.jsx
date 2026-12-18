import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';

import DashboardLayout from './DashboardLayout';

const mockNavigate = vi.fn();
const mockLogout = vi.fn();
const mockSetDarkMode = vi.fn();
const mockFetchPosts = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');

  return {
    ...actual,
    useNavigate: () => mockNavigate,
    Outlet: ({ context }) => (
      <div data-testid="outlet">
        <span>{context.user?.username}</span>
        <span>{context.posts.length} posts</span>
        <button onClick={context.onCreatePost}>Create from outlet</button>
      </div>
    ),
  };
});

vi.mock('../../hooks/useAuth', () => ({
  useAuth: () => ({
    user: {
      id: 1,
      username: 'johndoe',
      firstName: 'John',
    },
    logout: mockLogout,
  }),
}));

vi.mock('../../hooks/useTheme', () => ({
  useTheme: () => ({
    darkMode: false,
    setDarkMode: mockSetDarkMode,
  }),
}));

vi.mock('../../hooks/useMessagesContext', () => ({
  useMessagesContext: () => ({
    unreadCount: 3,
  }),
}));

vi.mock('../../hooks/usePosts', () => ({
  default: () => ({
    posts: [{ id: 1 }, { id: 2 }],
    loading: false,
    error: '',
    fetchPosts: mockFetchPosts,
  }),
}));

vi.mock('../../hooks/useSuggestions', () => ({
  default: () => ({
    suggestions: [{ id: 2, username: 'janedoe' }],
  }),
}));

vi.mock('./Sidebar', () => ({
  default: ({ user, unreadCount, onLogout, onCreatePost }) => (
    <div data-testid="sidebar">
      <span>{user.username}</span>
      <span>{unreadCount}</span>
      <button onClick={onLogout}>Logout</button>
      <button onClick={onCreatePost}>Sidebar create post</button>
    </div>
  ),
}));

vi.mock('./RightSidebar', () => ({
  default: ({ user, suggestions }) => (
    <div data-testid="right-sidebar">
      {user.username}
      {suggestions.length}
    </div>
  ),
}));

vi.mock('./MobileHeader', () => ({
  default: () => <div data-testid="mobile-header">Mobile Header</div>,
}));

vi.mock('./MobileNavigation', () => ({
  default: ({ onCreatePost }) => <button onClick={onCreatePost}>Mobile create post</button>,
}));

vi.mock('../modals/CreatePostModal', () => ({
  default: ({ onClose, onPostCreated }) => (
    <div data-testid="create-post-modal">
      <button onClick={onClose}>Close modal</button>
      <button onClick={onPostCreated}>Post created</button>
    </div>
  ),
}));

describe('DashboardLayout', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockFetchPosts.mockResolvedValue(undefined);
  });

  function renderLayout() {
    return render(
      <MemoryRouter initialEntries={['/home']}>
        <DashboardLayout />
      </MemoryRouter>,
    );
  }

  it('renders the main layout', () => {
    renderLayout();

    expect(screen.getByTestId('sidebar')).toBeInTheDocument();
    expect(screen.getByTestId('right-sidebar')).toBeInTheDocument();
    expect(screen.getByTestId('mobile-header')).toBeInTheDocument();
    expect(screen.getByTestId('outlet')).toBeInTheDocument();
  });

  it('renders the application shell with the light theme', () => {
    const { container } = renderLayout();

    expect(container.querySelector('.app-shell')).toHaveClass('light-theme');
  });

  it('renders the user information in the layout', () => {
    renderLayout();

    expect(screen.getAllByText('johndoe')).toHaveLength(2);
  });

  it('passes unread message count to the sidebar', () => {
    renderLayout();

    expect(screen.getByTestId('sidebar')).toHaveTextContent('3');
  });

  it('passes posts to the outlet', () => {
    renderLayout();

    expect(screen.getByText('2 posts')).toBeInTheDocument();
  });

  it('renders footer navigation links', () => {
    renderLayout();

    expect(screen.getByRole('link', { name: 'About' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Help' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Privacy' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Terms' })).toBeInTheDocument();
  });

  it('does not display the create post modal initially', () => {
    renderLayout();

    expect(screen.queryByTestId('create-post-modal')).not.toBeInTheDocument();
  });

  it('opens the create post modal from the sidebar', () => {
    renderLayout();

    fireEvent.click(screen.getByText('Sidebar create post'));

    expect(screen.getByTestId('create-post-modal')).toBeInTheDocument();
  });

  it('opens the create post modal from mobile navigation', () => {
    renderLayout();

    fireEvent.click(screen.getByText('Mobile create post'));

    expect(screen.getByTestId('create-post-modal')).toBeInTheDocument();
  });

  it('opens the create post modal from the outlet', () => {
    renderLayout();

    fireEvent.click(screen.getByText('Create from outlet'));

    expect(screen.getByTestId('create-post-modal')).toBeInTheDocument();
  });

  it('closes the create post modal', () => {
    renderLayout();

    fireEvent.click(screen.getByText('Sidebar create post'));
    fireEvent.click(screen.getByText('Close modal'));

    expect(screen.queryByTestId('create-post-modal')).not.toBeInTheDocument();
  });

  it('refreshes posts after creating a post', async () => {
    renderLayout();

    fireEvent.click(screen.getByText('Sidebar create post'));
    fireEvent.click(screen.getByText('Post created'));

    await waitFor(() => {
      expect(mockFetchPosts).toHaveBeenCalledTimes(1);
    });
  });

  it('closes the modal after successfully creating a post', async () => {
    renderLayout();

    fireEvent.click(screen.getByText('Sidebar create post'));
    fireEvent.click(screen.getByText('Post created'));

    await waitFor(() => {
      expect(screen.queryByTestId('create-post-modal')).not.toBeInTheDocument();
    });
  });

  it('navigates home after creating a post', async () => {
    renderLayout();

    fireEvent.click(screen.getByText('Sidebar create post'));
    fireEvent.click(screen.getByText('Post created'));

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/home');
    });
  });

  it('calls logout when logout is confirmed', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    renderLayout();

    fireEvent.click(screen.getByText('Logout'));

    expect(window.confirm).toHaveBeenCalled();
    expect(mockLogout).toHaveBeenCalledTimes(1);
  });

  it('does not logout when logout is cancelled', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false);

    renderLayout();

    fireEvent.click(screen.getByText('Logout'));

    expect(mockLogout).not.toHaveBeenCalled();
  });
});
