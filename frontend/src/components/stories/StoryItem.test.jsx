import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

import StoryItem from './StoryItem';

vi.mock('../common/Avatar', () => ({
  default: ({ initials, profilePictureUrl, color, size }) => (
    <div
      data-testid="avatar"
      data-initials={initials}
      data-picture={profilePictureUrl || ''}
      data-color={color}
      data-size={size}
    />
  ),
}));

describe('StoryItem', () => {
  const mockStory = {
    id: 1,
    name: 'jane',
    initials: 'JS',
    profilePictureUrl: 'https://example.com/jane.jpg',
    own: false,
  };

  it('renders the story username', () => {
    render(<StoryItem story={mockStory} />);

    expect(screen.getByText('jane')).toBeInTheDocument();
  });

  it('renders the story as a button', () => {
    render(<StoryItem story={mockStory} />);

    expect(screen.getByRole('button')).toBeInTheDocument();
  });

  it('renders the avatar with the correct properties', () => {
    render(<StoryItem story={mockStory} />);

    const avatar = screen.getByTestId('avatar');

    expect(avatar).toHaveAttribute('data-initials', 'JS');

    expect(avatar).toHaveAttribute('data-picture', 'https://example.com/jane.jpg');

    expect(avatar).toHaveAttribute('data-color', 'lavender');
    expect(avatar).toHaveAttribute('data-size', 'story');
  });

  it('does not display the add story indicator for other users', () => {
    render(<StoryItem story={mockStory} />);

    expect(screen.queryByText('+')).not.toBeInTheDocument();
  });

  it('displays the add story indicator for the current user', () => {
    render(
      <StoryItem
        story={{
          ...mockStory,
          name: 'Your story',
          own: true,
        }}
      />,
    );

    expect(screen.getByText('+')).toBeInTheDocument();
  });

  it('applies the own-story class for the current user', () => {
    const { container } = render(
      <StoryItem
        story={{
          ...mockStory,
          own: true,
        }}
      />,
    );

    expect(container.querySelector('.story-ring')).toHaveClass('own-story');
  });

  it('does not apply the own-story class for other users', () => {
    const { container } = render(<StoryItem story={mockStory} />);

    expect(container.querySelector('.story-ring')).not.toHaveClass('own-story');
  });

  it('renders without a profile picture', () => {
    render(
      <StoryItem
        story={{
          ...mockStory,
          profilePictureUrl: undefined,
        }}
      />,
    );

    expect(screen.getByTestId('avatar')).toHaveAttribute('data-picture', '');
  });
});
