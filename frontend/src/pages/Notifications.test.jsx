import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import Notifications from './Notifications';

describe('Notifications page', () => {
  beforeEach(() => {
    document.title = 'Test';
  });

  afterEach(() => {
    cleanup();
  });

  it('renders the notifications heading', () => {
    render(<Notifications />);

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Notifications ♡',
      }),
    ).toBeInTheDocument();
  });

  it('renders the activity label', () => {
    render(<Notifications />);

    expect(screen.getByText('YOUR ACTIVITY')).toBeInTheDocument();
  });

  it('renders the introductory description', () => {
    render(<Notifications />);

    expect(
      screen.getByText("Stay updated with what's happening in your community."),
    ).toBeInTheDocument();
  });

  it('renders the empty notification state', () => {
    render(<Notifications />);

    expect(
      screen.getByRole('heading', {
        level: 3,
        name: "You're all caught up!",
      }),
    ).toBeInTheDocument();
  });

  it('renders the empty state description', () => {
    render(<Notifications />);

    expect(screen.getByText('New notifications will appear here.')).toBeInTheDocument();
  });

  it('renders the community icon', () => {
    render(<Notifications />);

    expect(screen.getByText('♡')).toBeInTheDocument();
  });

  it('sets the correct document title', () => {
    render(<Notifications />);

    expect(document.title).toBe('Notifications | Connectly');
  });
});
