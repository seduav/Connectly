import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';

import LoadingSpinner from './LoadingSpinner';

describe('LoadingSpinner component', () => {
  it('renders the loading spinner', () => {
    const { container } = render(<LoadingSpinner />);

    expect(container.querySelector('.loading-spinner')).toBeInTheDocument();
  });

  it('renders inside the empty-feed container', () => {
    const { container } = render(<LoadingSpinner />);

    expect(container.firstChild).toHaveClass('empty-feed');
  });

  it('displays the supplied loading message', () => {
    render(<LoadingSpinner message="Loading posts..." />);

    expect(screen.getByText('Loading posts...')).toBeInTheDocument();
  });

  it('does not render a message when none is supplied', () => {
    render(<LoadingSpinner />);

    expect(screen.queryByRole('paragraph')).not.toBeInTheDocument();
  });

  it('does not render a message when an empty string is supplied', () => {
    const { container } = render(<LoadingSpinner message="" />);

    expect(container.querySelector('p')).not.toBeInTheDocument();
  });

  it('renders a custom message correctly', () => {
    render(<LoadingSpinner message="Please wait while we load your community..." />);

    expect(screen.getByText('Please wait while we load your community...')).toBeInTheDocument();
  });
});
