import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

import Stories from './Stories';
import { getInitials } from '../../utils/userUtils';

vi.mock('./StoryItem', () => ({
  default: ({ story }) => (
    <div data-testid="story-item">
      <span>{story.name}</span>
      <span>{story.initials}</span>
      <span>{story.own ? 'Own story' : 'User story'}</span>
      <span>{story.profilePictureUrl}</span>
    </div>
  ),
}));

vi.mock('../../utils/userUtils', () => ({
  getInitials: vi.fn((firstName, lastName) => {
    return `${firstName?.[0] || ''}${lastName?.[0] || ''}`;
  }),
}));

describe('Stories', () => {
  const mockUser = {
    firstName: 'John',
    lastName: 'Doe',
    profilePictureUrl: 'https://example.com/john.jpg',
  };

  const mockUsers = [
    {
      id: 1,
      username: 'jane',
      firstName: 'Jane',
      lastName: 'Smith',
      profilePictureUrl: 'https://example.com/jane.jpg',
    },
    {
      id: 2,
      username: 'alex',
      firstName: 'Alex',
      lastName: 'Brown',
      profilePictureUrl: 'https://example.com/alex.jpg',
    },
  ];

  it('renders the stories section heading', () => {
    render(<Stories users={mockUsers} user={mockUser} />);

    expect(screen.getByRole('heading', { name: 'Stories' })).toBeInTheDocument();

    expect(screen.getByText('See what your friends are sharing')).toBeInTheDocument();
  });

  it('renders the current user story first', () => {
    render(<Stories users={mockUsers} user={mockUser} />);

    const stories = screen.getAllByTestId('story-item');

    expect(stories).toHaveLength(3);
    expect(stories[0]).toHaveTextContent('Your story');
    expect(stories[0]).toHaveTextContent('JD');
    expect(stories[0]).toHaveTextContent('Own story');
  });

  it('renders stories for all provided users', () => {
    render(<Stories users={mockUsers} user={mockUser} />);

    expect(screen.getAllByTestId('story-item')).toHaveLength(3);

    expect(screen.getByText('jane')).toBeInTheDocument();
    expect(screen.getByText('alex')).toBeInTheDocument();
  });

  it('generates initials for each user', () => {
    render(<Stories users={mockUsers} user={mockUser} />);

    expect(getInitials).toHaveBeenCalledWith('John', 'Doe');
    expect(getInitials).toHaveBeenCalledWith('Jane', 'Smith');
    expect(getInitials).toHaveBeenCalledWith('Alex', 'Brown');
  });

  it('passes profile pictures to story items', () => {
    render(<Stories users={mockUsers} user={mockUser} />);

    expect(screen.getByText('https://example.com/john.jpg')).toBeInTheDocument();

    expect(screen.getByText('https://example.com/jane.jpg')).toBeInTheDocument();

    expect(screen.getByText('https://example.com/alex.jpg')).toBeInTheDocument();
  });

  it('renders the current user story when no other users exist', () => {
    render(<Stories user={mockUser} />);

    const stories = screen.getAllByTestId('story-item');

    expect(stories).toHaveLength(1);
    expect(stories[0]).toHaveTextContent('Your story');
  });

  it('renders an empty story list when users and user are missing', () => {
    render(<Stories />);

    const stories = screen.getAllByTestId('story-item');

    expect(stories).toHaveLength(1);
    expect(stories[0]).toHaveTextContent('Your story');
  });

  it('handles missing user profile information', () => {
    render(<Stories user={{}} />);

    expect(screen.getByText('Your story')).toBeInTheDocument();

    expect(getInitials).toHaveBeenCalledWith(undefined, undefined);
  });

  it('marks other users stories as non-own stories', () => {
    render(<Stories users={mockUsers} user={mockUser} />);

    const stories = screen.getAllByTestId('story-item');

    expect(stories[0]).toHaveTextContent('Own story');
    expect(stories[1]).toHaveTextContent('User story');
    expect(stories[2]).toHaveTextContent('User story');
  });
});
