import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import PostHeader from './PostHeader';

vi.mock('../common/Avatar', () => ({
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

vi.mock('./PostMenu', () => ({
  default: ({ show, onToggle, onEdit, onDelete, loading }) => (
    <div data-testid="post-menu">
      <button onClick={onToggle}>Toggle menu</button>
      {show && (
        <>
          <button onClick={onEdit} disabled={loading}>
            Edit
          </button>
          <button onClick={onDelete} disabled={loading}>
            Delete
          </button>
        </>
      )}
    </div>
  ),
}));

vi.mock('../../utils/userUtils', () => ({
  getInitials: vi.fn((username) => {
    if (!username) return '';
    return username.substring(0, 2).toUpperCase();
  }),
}));

vi.mock('../../utils/dateUtils', () => ({
  formatPostDate: vi.fn(() => 'Jan 15, 2025'),
  hasBeenEdited: vi.fn((createdAt, updatedAt) => createdAt !== updatedAt),
}));

import { getInitials } from '../../utils/userUtils';
import { formatPostDate, hasBeenEdited } from '../../utils/dateUtils';

describe('PostHeader', () => {
  let onToggleMenu;
  let onEdit;
  let onDelete;

  const post = {
    id: 123,
    authorUsername: 'johnsmith',
    authorProfilePictureUrl: 'https://example.com/avatar.png',
    createdAt: '2025-01-15T10:00:00Z',
    updatedAt: '2025-01-15T10:00:00Z',
  };

  beforeEach(() => {
    vi.clearAllMocks();

    onToggleMenu = vi.fn();
    onEdit = vi.fn();
    onDelete = vi.fn();
  });

  const renderComponent = (props = {}) => {
    return render(
      <MemoryRouter>
        <PostHeader
          post={post}
          isPostAuthor={false}
          showPostMenu={false}
          onToggleMenu={onToggleMenu}
          onEdit={onEdit}
          onDelete={onDelete}
          postLoading={false}
          {...props}
        />
      </MemoryRouter>,
    );
  };

  it('renders the post header', () => {
    const { container } = renderComponent();

    expect(container.querySelector('.post-header')).toBeInTheDocument();
  });

  it('displays the author username', () => {
    renderComponent();

    expect(screen.getByText('johnsmith')).toBeInTheDocument();
  });

  it('displays the formatted post date', () => {
    renderComponent();

    expect(screen.getByText('Jan 15, 2025')).toBeInTheDocument();

    expect(formatPostDate).toHaveBeenCalledWith(post.createdAt);
  });

  it('displays the author avatar', () => {
    renderComponent();

    expect(screen.getByTestId('avatar')).toBeInTheDocument();
  });

  it('passes author initials to Avatar', () => {
    renderComponent();

    expect(getInitials).toHaveBeenCalledWith('johnsmith');

    expect(screen.getByTestId('avatar')).toHaveAttribute('data-initials', 'JO');
  });

  it('passes the profile picture URL to Avatar', () => {
    renderComponent();

    expect(screen.getByTestId('avatar')).toHaveAttribute(
      'data-picture',
      'https://example.com/avatar.png',
    );
  });

  it('passes the lavender color to Avatar', () => {
    renderComponent();

    expect(screen.getByTestId('avatar')).toHaveAttribute('data-color', 'lavender');
  });

  it('links the avatar to the author profile', () => {
    renderComponent();

    expect(screen.getByRole('link')).toHaveAttribute('href', '/home/profile/johnsmith');
  });

  it('does not display the post menu for another user', () => {
    renderComponent({ isPostAuthor: false });

    expect(screen.queryByTestId('post-menu')).not.toBeInTheDocument();
  });

  it('displays the post menu for the post author', () => {
    renderComponent({ isPostAuthor: true });

    expect(screen.getByTestId('post-menu')).toBeInTheDocument();
  });

  it('passes the menu visibility state', () => {
    renderComponent({
      isPostAuthor: true,
      showPostMenu: true,
    });

    expect(screen.getByText('Edit')).toBeInTheDocument();
    expect(screen.getByText('Delete')).toBeInTheDocument();
  });

  it('calls onToggleMenu when menu is toggled', () => {
    renderComponent({ isPostAuthor: true });

    fireEvent.click(screen.getByText('Toggle menu'));

    expect(onToggleMenu).toHaveBeenCalledTimes(1);
  });

  it('calls onEdit when edit is clicked', () => {
    renderComponent({
      isPostAuthor: true,
      showPostMenu: true,
    });

    fireEvent.click(screen.getByText('Edit'));

    expect(onEdit).toHaveBeenCalledTimes(1);
  });

  it('calls onDelete when delete is clicked', () => {
    renderComponent({
      isPostAuthor: true,
      showPostMenu: true,
    });

    fireEvent.click(screen.getByText('Delete'));

    expect(onDelete).toHaveBeenCalledTimes(1);
  });

  it('passes loading state to the post menu', () => {
    renderComponent({
      isPostAuthor: true,
      showPostMenu: true,
      postLoading: true,
    });

    expect(screen.getByText('Edit')).toBeDisabled();
    expect(screen.getByText('Delete')).toBeDisabled();
  });

  it('does not display edited indicator when post is unchanged', () => {
    renderComponent();

    expect(screen.queryByText('· Edited')).not.toBeInTheDocument();

    expect(hasBeenEdited).toHaveBeenCalledWith(post.createdAt, post.updatedAt);
  });

  it('displays edited indicator when post has been updated', () => {
    renderComponent({
      post: {
        ...post,
        updatedAt: '2025-01-16T10:00:00Z',
      },
    });

    expect(screen.getByText('· Edited')).toBeInTheDocument();
  });
});
