import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { render, screen, cleanup, within } from '@testing-library/react';

import { MemoryRouter, Routes, Route, Outlet } from 'react-router-dom';

import Explore from './Explore';

const mockSuggestions = [
  {
    id: 1,
    username: 'johndoe',
    firstName: 'John',
    lastName: 'Doe',
    profilePictureUrl: '/images/john.jpg',
  },
  {
    id: 2,
    username: 'janedoe',
    firstName: 'Jane',
    lastName: 'Smith',
    profilePictureUrl: null,
  },
  {
    id: 3,
    username: 'alexjohnson',
    firstName: 'Alex',
    lastName: 'Johnson',
    profilePictureUrl: null,
  },
];

const mockPosts = [
  {
    id: 1,
    authorUsername: 'johndoe',
    content: 'John post one',
  },
  {
    id: 2,
    authorUsername: 'johndoe',
    content: 'John post two',
  },
  {
    id: 3,
    authorUsername: 'janedoe',
    content: 'Jane post',
  },
  {
    id: 4,
    authorUsername: 'someoneelse',
    content: 'Another user post',
  },
];

vi.mock('../components/common/Avatar', () => ({
  default: ({ initials, profilePictureUrl, color }) => (
    <div
      data-testid="avatar"
      data-initials={initials}
      data-picture={profilePictureUrl || ''}
      data-color={color}
    >
      {initials}
    </div>
  ),
}));

function ExploreOutlet({ suggestions = mockSuggestions, posts = mockPosts } = {}) {
  return (
    <Outlet
      context={{
        suggestions,
        posts,
      }}
    />
  );
}

function renderExplore({ suggestions = mockSuggestions, posts = mockPosts } = {}) {
  return render(
    <MemoryRouter initialEntries={['/explore']}>
      <Routes>
        <Route element={<ExploreOutlet suggestions={suggestions} posts={posts} />}>
          <Route path="/explore" element={<Explore />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe('Explore page', () => {
  beforeEach(() => {
    document.title = 'Test';
  });

  afterEach(() => {
    cleanup();
  });

  describe('Page rendering', () => {
    it('renders the Explore heading', () => {
      renderExplore();

      expect(
        screen.getByRole('heading', {
          name: 'Explore Connectly ✦',
        }),
      ).toBeInTheDocument();
    });

    it('renders the DISCOVER label', () => {
      renderExplore();

      expect(screen.getByText('DISCOVER')).toBeInTheDocument();
    });

    it('renders the page description', () => {
      renderExplore();

      expect(screen.getByText('Discover people and new communities.')).toBeInTheDocument();
    });

    it('sets the correct document title', () => {
      renderExplore();

      expect(document.title).toBe('Explore | Connectly');
    });
  });

  describe('Suggestions', () => {
    it('renders all suggested users', () => {
      renderExplore();

      expect(screen.getByText('johndoe')).toBeInTheDocument();
      expect(screen.getByText('janedoe')).toBeInTheDocument();
      expect(screen.getByText('alexjohnson')).toBeInTheDocument();
    });

    it('renders each user full name', () => {
      renderExplore();

      expect(screen.getByText('John Doe')).toBeInTheDocument();
      expect(screen.getByText('Jane Smith')).toBeInTheDocument();
      expect(screen.getByText('Alex Johnson')).toBeInTheDocument();
    });

    it('renders an Avatar for every suggested user', () => {
      renderExplore();

      expect(screen.getAllByTestId('avatar')).toHaveLength(3);
    });

    it('passes the correct initials to Avatar', () => {
      renderExplore();

      const avatars = screen.getAllByTestId('avatar');

      expect(avatars[0]).toHaveAttribute('data-initials', 'JD');
      expect(avatars[1]).toHaveAttribute('data-initials', 'JS');
      expect(avatars[2]).toHaveAttribute('data-initials', 'AJ');
    });

    it('passes profile picture URLs to Avatar', () => {
      renderExplore();

      const avatars = screen.getAllByTestId('avatar');

      expect(avatars[0]).toHaveAttribute('data-picture', '/images/john.jpg');

      expect(avatars[1]).toHaveAttribute('data-picture', '');
    });

    it('uses the lavender avatar color', () => {
      renderExplore();

      screen.getAllByTestId('avatar').forEach((avatar) => {
        expect(avatar).toHaveAttribute('data-color', 'lavender');
      });
    });
  });

  describe('Post counts', () => {
    it('displays the correct post count for each user', () => {
      renderExplore();

      const johnLink = screen.getByRole('link', {
        name: /johndoe/i,
      });

      const janeLink = screen.getByRole('link', {
        name: /janedoe/i,
      });

      const alexLink = screen.getByRole('link', {
        name: /alexjohnson/i,
      });

      expect(within(johnLink).getByText('2')).toBeInTheDocument();
      expect(within(janeLink).getByText('1')).toBeInTheDocument();
      expect(within(alexLink).getByText('0')).toBeInTheDocument();
    });

    it('uses singular Post for one post', () => {
      renderExplore();

      const janeLink = screen.getByRole('link', {
        name: /janedoe/i,
      });

      expect(within(janeLink).getByText('Post')).toBeInTheDocument();
    });

    it('uses plural Posts for multiple posts', () => {
      renderExplore();

      const johnLink = screen.getByRole('link', {
        name: /johndoe/i,
      });

      expect(within(johnLink).getByText('Posts')).toBeInTheDocument();
    });

    it('uses plural Posts when a user has zero posts', () => {
      renderExplore();

      const alexLink = screen.getByRole('link', {
        name: /alexjohnson/i,
      });

      expect(within(alexLink).getByText('Posts')).toBeInTheDocument();
    });

    it('does not count posts belonging to other users', () => {
      renderExplore();

      const janeLink = screen.getByRole('link', {
        name: /janedoe/i,
      });

      expect(within(janeLink).getByText('1')).toBeInTheDocument();
    });
  });

  describe('Profile navigation', () => {
    it('links each suggested user to their profile', () => {
      renderExplore();

      expect(
        screen.getByRole('link', {
          name: /johndoe/i,
        }),
      ).toHaveAttribute('href', '/home/profile/johndoe');

      expect(
        screen.getByRole('link', {
          name: /janedoe/i,
        }),
      ).toHaveAttribute('href', '/home/profile/janedoe');

      expect(
        screen.getByRole('link', {
          name: /alexjohnson/i,
        }),
      ).toHaveAttribute('href', '/home/profile/alexjohnson');
    });
  });

  describe('Empty state', () => {
    it('displays a message when no suggestions are available', () => {
      renderExplore({
        suggestions: [],
        posts: [],
      });

      expect(screen.getByText('No suggestions available.')).toBeInTheDocument();
    });

    it('does not render user links when suggestions are empty', () => {
      renderExplore({
        suggestions: [],
        posts: [],
      });

      expect(screen.queryAllByRole('link')).toHaveLength(0);
    });

    it('does not display the empty state when suggestions exist', () => {
      renderExplore();

      expect(screen.queryByText('No suggestions available.')).not.toBeInTheDocument();
    });
  });

  describe('Default context values', () => {
    it('renders the empty state when outlet context values are missing', () => {
      render(
        <MemoryRouter initialEntries={['/explore']}>
          <Routes>
            <Route element={<Outlet context={{}} />}>
              <Route path="/explore" element={<Explore />} />
            </Route>
          </Routes>
        </MemoryRouter>,
      );

      expect(screen.getByText('No suggestions available.')).toBeInTheDocument();
    });
  });
});
