import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';

import PostMenu from './PostMenu';

describe('PostMenu', () => {
  let onToggle;
  let onEdit;
  let onDelete;

  beforeEach(() => {
    vi.clearAllMocks();

    onToggle = vi.fn();
    onEdit = vi.fn();
    onDelete = vi.fn();
  });

  const renderComponent = (props = {}) => {
    return render(
      <PostMenu
        show={false}
        onToggle={onToggle}
        onEdit={onEdit}
        onDelete={onDelete}
        loading={false}
        {...props}
      />,
    );
  };

  it('renders the more options button', () => {
    renderComponent();

    expect(
      screen.getByRole('button', {
        name: 'More post options',
      }),
    ).toBeInTheDocument();
  });

  it('sets aria-expanded to false when menu is closed', () => {
    renderComponent();

    expect(
      screen.getByRole('button', {
        name: 'More post options',
      }),
    ).toHaveAttribute('aria-expanded', 'false');
  });

  it('sets aria-expanded to true when menu is open', () => {
    renderComponent({ show: true });

    expect(
      screen.getByRole('button', {
        name: 'More post options',
      }),
    ).toHaveAttribute('aria-expanded', 'true');
  });

  it('does not display dropdown when closed', () => {
    renderComponent();

    expect(screen.queryByText('Edit post')).not.toBeInTheDocument();

    expect(screen.queryByText('Delete post')).not.toBeInTheDocument();
  });

  it('displays dropdown when open', () => {
    renderComponent({ show: true });

    expect(screen.getByText('Edit post')).toBeInTheDocument();
    expect(screen.getByText('Delete post')).toBeInTheDocument();
  });

  it('calls onToggle when more options is clicked', () => {
    renderComponent();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'More post options',
      }),
    );

    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it('calls onEdit when edit post is clicked', () => {
    renderComponent({ show: true });

    fireEvent.click(screen.getByText('Edit post'));

    expect(onEdit).toHaveBeenCalledTimes(1);
  });

  it('calls onDelete when delete post is clicked', () => {
    renderComponent({ show: true });

    fireEvent.click(screen.getByText('Delete post'));

    expect(onDelete).toHaveBeenCalledTimes(1);
  });

  it('disables edit button while loading', () => {
    renderComponent({
      show: true,
      loading: true,
    });

    expect(screen.getByText('Edit post').closest('button')).toBeDisabled();
  });

  it('disables delete button while loading', () => {
    renderComponent({
      show: true,
      loading: true,
    });

    expect(screen.getByText('Delete post').closest('button')).toBeDisabled();
  });

  it('enables edit and delete buttons when not loading', () => {
    renderComponent({
      show: true,
      loading: false,
    });

    expect(screen.getByText('Edit post').closest('button')).toBeEnabled();

    expect(screen.getByText('Delete post').closest('button')).toBeEnabled();
  });

  it('does not display menu actions when closed even while loading', () => {
    renderComponent({
      show: false,
      loading: true,
    });

    expect(screen.queryByText('Edit post')).not.toBeInTheDocument();

    expect(screen.queryByText('Delete post')).not.toBeInTheDocument();
  });

  it('renders the correct menu container classes', () => {
    const { container } = renderComponent({ show: true });

    expect(container.querySelector('.post-menu-container')).toBeInTheDocument();

    expect(container.querySelector('.post-dropdown-menu')).toBeInTheDocument();
  });

  it('renders the delete option with its delete class', () => {
    renderComponent({ show: true });

    expect(screen.getByText('Delete post').closest('button')).toHaveClass('delete-post-option');
  });
});
