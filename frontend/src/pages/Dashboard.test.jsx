import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { render, screen, cleanup, within } from '@testing-library/react';

import userEvent from '@testing-library/user-event';

import { MemoryRouter, Routes, Route, Outlet } from 'react-router-dom';

import Dashboard from './Dashboard';

// Mock child components to focus on Dashboard behaviour.
vi.mock('../components/stories/Stories', () => ({
  default: ({ users, user }) => (
    <div data-testid="stories" data-users-count={users?.length} data-user={user?.username}>
      Stories
    </div>
  ),
}));

vi.mock('../components/posts/PostCard', () => ({
  default: ({ post, user, onPostUpdated, onPostDeleted }) => (
    <article data-testid="post-card" data-post-id={post.id}>
      <span>{post.content}</span>
      <span>{user?.username}</span>

      <button onClick={onPostUpdated}>Update post</button>
      <button onClick={onPostDeleted}>Delete post</button>
    </article>
  ),
}));

vi.mock('../components/common/LoadingSpinner', () => ({
  default: ({ message }) => <div data-testid="loading-spinner">{message}</div>,
}));

const mockUser = {
  id: 1,
  username: 'johndoe',
  firstName: 'John',
};

const mockSuggestions = [
  {
    id: 2,
    username: 'janedoe',
    firstName: 'Jane',
  },
  {
    id: 3,
    username: 'alexsmith',
    firstName: 'Alex',
  },
];

const mockPosts = [
  {
    id: 1,
    content: 'My first post',
    authorUsername: 'johndoe',
  },
  {
    id: 2,
    content: 'Another community post',
    authorUsername: 'janedoe',
  },
];

const mockFetchPosts = vi.fn();
const mockOnCreatePost = vi.fn();

function renderDashboard({
  user = mockUser,
  posts = mockPosts,
  loading = false,
  error = null,
  suggestions = mockSuggestions,
  fetchPosts = mockFetchPosts,
  onCreatePost = mockOnCreatePost,
} = {}) {
  const context = {
    user,
    posts,
    loading,
    error,
    suggestions,
    fetchPosts,
    onCreatePost,
  };

  return render(
    <MemoryRouter initialEntries={['/home']}>
      <Routes>
        <Route element={<Outlet context={context} />}>
          <Route path="/home" element={<Dashboard />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe('Dashboard page', () => {
  beforeEach(() => {
    document.title = 'Test';

    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  describe('Page rendering', () => {
    it('renders the personalized welcome heading', () => {
      renderDashboard();

      expect(
        screen.getByRole('heading', {
          name: /Good morning, John/,
        }),
      ).toBeInTheDocument();
    });

    it('uses the username when first name is unavailable', () => {
      renderDashboard({
        user: {
          username: 'johndoe',
        },
      });

      expect(
        screen.getByRole('heading', {
          name: /Good morning, johndoe/,
        }),
      ).toBeInTheDocument();
    });

    it('renders the YOUR COMMUNITY label', () => {
      renderDashboard();

      expect(screen.getByText('YOUR COMMUNITY')).toBeInTheDocument();
    });

    it('renders the welcome description', () => {
      renderDashboard();

      expect(screen.getByText("Here's what's happening in your world today.")).toBeInTheDocument();
    });

    it('sets the correct document title', () => {
      renderDashboard();

      expect(document.title).toBe('Home | Connectly');
    });

    it('renders the feed heading', () => {
      renderDashboard();

      expect(
        screen.getByRole('heading', {
          name: 'Your feed',
        }),
      ).toBeInTheDocument();
    });
  });

  describe('Post creation', () => {
    it('renders the create post button', () => {
      renderDashboard();

      expect(
        screen.getByRole('button', {
          name: '+ Create post',
        }),
      ).toBeInTheDocument();
    });

    it('calls onCreatePost when the create post button is clicked', async () => {
      const user = userEvent.setup();

      renderDashboard();

      await user.click(
        screen.getByRole('button', {
          name: '+ Create post',
        }),
      );

      expect(mockOnCreatePost).toHaveBeenCalledTimes(1);
    });
  });

  describe('Stories', () => {
    it('renders the Stories component', () => {
      renderDashboard();

      expect(screen.getByTestId('stories')).toBeInTheDocument();
    });

    it('passes suggestions to Stories', () => {
      renderDashboard();

      expect(screen.getByTestId('stories')).toHaveAttribute('data-users-count', '2');
    });

    it('passes the current user to Stories', () => {
      renderDashboard();

      expect(screen.getByTestId('stories')).toHaveAttribute('data-user', 'johndoe');
    });

    it('passes an empty suggestions array when suggestions are empty', () => {
      renderDashboard({
        suggestions: [],
      });

      expect(screen.getByTestId('stories')).toHaveAttribute('data-users-count', '0');
    });
  });

  describe('Feed rendering', () => {
    it('renders all posts', () => {
      renderDashboard();

      expect(screen.getAllByTestId('post-card')).toHaveLength(2);
    });

    it('renders the correct post content', () => {
      renderDashboard();

      expect(screen.getByText('My first post')).toBeInTheDocument();

      expect(screen.getByText('Another community post')).toBeInTheDocument();
    });

    it('passes the correct post IDs to PostCard', () => {
      renderDashboard();

      const cards = screen.getAllByTestId('post-card');

      expect(cards[0]).toHaveAttribute('data-post-id', '1');
      expect(cards[1]).toHaveAttribute('data-post-id', '2');
    });

    it('passes the current user to PostCard', () => {
      renderDashboard();

      const cards = screen.getAllByTestId('post-card');

      cards.forEach((card) => {
        expect(within(card).getByText('johndoe')).toBeInTheDocument();
      });
    });

    it('does not render post cards when posts are empty', () => {
      renderDashboard({
        posts: [],
      });

      expect(screen.queryAllByTestId('post-card')).toHaveLength(0);
    });

    it('calls fetchPosts when a post is updated', async () => {
      const user = userEvent.setup();

      renderDashboard();

      const firstCard = screen.getAllByTestId('post-card')[0];

      await user.click(
        within(firstCard).getByRole('button', {
          name: 'Update post',
        }),
      );

      expect(mockFetchPosts).toHaveBeenCalledTimes(1);
    });

    it('calls fetchPosts when a post is deleted', async () => {
      const user = userEvent.setup();

      renderDashboard();

      const firstCard = screen.getAllByTestId('post-card')[0];

      await user.click(
        within(firstCard).getByRole('button', {
          name: 'Delete post',
        }),
      );

      expect(mockFetchPosts).toHaveBeenCalledTimes(1);
    });
  });

  describe('Refresh functionality', () => {
    it('renders the Refresh button', () => {
      renderDashboard();

      expect(
        screen.getByRole('button', {
          name: /Refresh/,
        }),
      ).toBeInTheDocument();
    });

    it('calls fetchPosts when Refresh is clicked', async () => {
      const user = userEvent.setup();

      renderDashboard();

      await user.click(
        screen.getByRole('button', {
          name: /Refresh/,
        }),
      );

      expect(mockFetchPosts).toHaveBeenCalledTimes(1);
    });

    it('disables the Refresh button while loading', () => {
      renderDashboard({
        loading: true,
      });

      expect(
        screen.getByRole('button', {
          name: 'Loading...',
        }),
      ).toBeDisabled();
    });

    it('displays Loading instead of Refresh while loading', () => {
      renderDashboard({
        loading: true,
      });

      expect(
        screen.queryByRole('button', {
          name: /Refresh/,
        }),
      ).not.toBeInTheDocument();
    });
  });

  describe('Loading state', () => {
    it('renders the loading spinner while loading', () => {
      renderDashboard({
        loading: true,
      });

      expect(screen.getByTestId('loading-spinner')).toBeInTheDocument();
    });

    it('passes the correct loading message', () => {
      renderDashboard({
        loading: true,
      });

      expect(screen.getByText('Loading your community...')).toBeInTheDocument();
    });

    it('does not render post cards while loading', () => {
      renderDashboard({
        loading: true,
      });

      expect(screen.queryAllByTestId('post-card')).toHaveLength(0);
    });

    it('does not render the error message while loading', () => {
      renderDashboard({
        loading: true,
        error: 'Something went wrong',
      });

      expect(screen.queryByText('Something went wrong')).not.toBeInTheDocument();
    });
  });

  describe('Error state', () => {
    it('displays the error message', () => {
      renderDashboard({
        error: 'Unable to load posts.',
      });

      expect(screen.getByText('Unable to load posts.')).toBeInTheDocument();
    });

    it('renders the Try again button', () => {
      renderDashboard({
        error: 'Unable to load posts.',
      });

      expect(
        screen.getByRole('button', {
          name: 'Try again',
        }),
      ).toBeInTheDocument();
    });

    it('calls fetchPosts when Try again is clicked', async () => {
      const user = userEvent.setup();

      renderDashboard({
        error: 'Unable to load posts.',
      });

      await user.click(
        screen.getByRole('button', {
          name: 'Try again',
        }),
      );

      expect(mockFetchPosts).toHaveBeenCalledTimes(1);
    });

    it('does not render post cards when an error exists', () => {
      renderDashboard({
        error: 'Unable to load posts.',
      });

      expect(screen.queryAllByTestId('post-card')).toHaveLength(0);
    });

    it('does not display the empty feed message when an error exists', () => {
      renderDashboard({
        posts: [],
        error: 'Unable to load posts.',
      });

      expect(screen.queryByText('Your feed is waiting for you')).not.toBeInTheDocument();
    });
  });

  describe('Empty feed state', () => {
    it('displays the empty feed heading when there are no posts', () => {
      renderDashboard({
        posts: [],
      });

      expect(
        screen.getByRole('heading', {
          name: 'Your feed is waiting for you',
        }),
      ).toBeInTheDocument();
    });

    it('displays the empty feed description', () => {
      renderDashboard({
        posts: [],
      });

      expect(
        screen.getByText('There are no posts yet. Share your first moment with your community!'),
      ).toBeInTheDocument();
    });

    it('renders the create your first post button', () => {
      renderDashboard({
        posts: [],
      });

      expect(
        screen.getByRole('button', {
          name: '+ Create your first post',
        }),
      ).toBeInTheDocument();
    });

    it('calls onCreatePost when the empty feed create button is clicked', async () => {
      const user = userEvent.setup();

      renderDashboard({
        posts: [],
      });

      await user.click(
        screen.getByRole('button', {
          name: '+ Create your first post',
        }),
      );

      expect(mockOnCreatePost).toHaveBeenCalledTimes(1);
    });

    it('does not render the empty feed message when posts exist', () => {
      renderDashboard();

      expect(screen.queryByText('Your feed is waiting for you')).not.toBeInTheDocument();
    });
  });
});
