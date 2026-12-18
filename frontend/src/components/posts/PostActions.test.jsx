import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';

import PostActions from './PostActions';

describe('PostActions', () => {
  let onToggleLike;
  let onToggleComments;

  beforeEach(() => {
    vi.clearAllMocks();

    onToggleLike = vi.fn();
    onToggleComments = vi.fn();

    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { href: 'http://localhost/posts/123' },
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  const renderComponent = (props = {}) => {
    return render(
      <PostActions
        liked={false}
        likeLoading={false}
        onToggleLike={onToggleLike}
        onToggleComments={onToggleComments}
        commentsOpen={false}
        {...props}
      />,
    );
  };

  it('renders all post actions', () => {
    renderComponent();

    expect(screen.getByText('Like')).toBeInTheDocument();
    expect(screen.getByText('Comment')).toBeInTheDocument();
    expect(screen.getByText('Share')).toBeInTheDocument();
  });

  it('displays the liked state', () => {
    renderComponent({ liked: true });

    expect(screen.getByText('Liked')).toBeInTheDocument();
    expect(screen.getByText('♥')).toBeInTheDocument();
  });

  it('displays the unliked state', () => {
    renderComponent();

    expect(screen.getByText('Like')).toBeInTheDocument();
    expect(screen.getByText('♡')).toBeInTheDocument();
  });

  it('adds the liked class when liked', () => {
    renderComponent({ liked: true });

    expect(screen.getByText('Liked').closest('button')).toHaveClass('liked');
  });

  it('calls onToggleLike when like is clicked', () => {
    renderComponent();

    fireEvent.click(screen.getByText('Like'));

    expect(onToggleLike).toHaveBeenCalledTimes(1);
  });

  it('disables like button while loading', () => {
    renderComponent({ likeLoading: true });

    expect(screen.getByText('Like').closest('button')).toBeDisabled();
  });

  it('enables like button when not loading', () => {
    renderComponent();

    expect(screen.getByText('Like').closest('button')).toBeEnabled();
  });

  it('displays Comment when comments are closed', () => {
    renderComponent({ commentsOpen: false });

    expect(screen.getByText('Comment')).toBeInTheDocument();
  });

  it('displays Hide comments when comments are open', () => {
    renderComponent({ commentsOpen: true });

    expect(screen.getByText('Hide comments')).toBeInTheDocument();
  });

  it('calls onToggleComments when comment is clicked', () => {
    renderComponent();

    fireEvent.click(screen.getByText('Comment'));

    expect(onToggleComments).toHaveBeenCalledTimes(1);
  });

  it('calls onToggleComments when hide comments is clicked', () => {
    renderComponent({ commentsOpen: true });

    fireEvent.click(screen.getByText('Hide comments'));

    expect(onToggleComments).toHaveBeenCalledTimes(1);
  });

  it('renders the share button', () => {
    renderComponent();

    expect(screen.getByRole('button', { name: /share/i })).toBeInTheDocument();
  });

  it('uses navigator.share when available', async () => {
    const shareMock = vi.fn().mockResolvedValue(undefined);

    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: shareMock,
    });

    renderComponent();

    fireEvent.click(screen.getByText('Share'));

    await waitFor(() => {
      expect(shareMock).toHaveBeenCalledWith({
        title: 'Connectly post',
        text: 'Check out this post on Connectly!',
        url: window.location.href,
      });
    });
  });

  it('uses clipboard when navigator.share is unavailable', () => {
    const writeText = vi.fn().mockResolvedValue(undefined);

    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: undefined,
    });

    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });

    renderComponent();

    fireEvent.click(screen.getByText('Share'));

    expect(writeText).toHaveBeenCalledWith(window.location.href);
  });

  it('does not throw when sharing is unavailable', () => {
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: undefined,
    });

    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: undefined,
    });

    renderComponent();

    expect(() => {
      fireEvent.click(screen.getByText('Share'));
    }).not.toThrow();
  });

  it('logs an error when sharing fails', async () => {
    const error = new Error('Share failed');
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: vi.fn().mockRejectedValue(error),
    });

    renderComponent();

    fireEvent.click(screen.getByText('Share'));

    await waitFor(() => {
      expect(consoleSpy).toHaveBeenCalledWith('Share failed:', error);
    });
  });

  it('does not log an error when sharing is cancelled', async () => {
    const error = new Error('Cancelled');
    error.name = 'AbortError';

    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: vi.fn().mockRejectedValue(error),
    });

    renderComponent();

    fireEvent.click(screen.getByText('Share'));

    await waitFor(() => {
      expect(navigator.share).toHaveBeenCalled();
    });

    await Promise.resolve();

    expect(consoleSpy).not.toHaveBeenCalled();
  });
});
