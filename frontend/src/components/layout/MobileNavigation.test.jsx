import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { MemoryRouter, useLocation } from 'react-router-dom';

import MobileNavigation from './MobileNavigation';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');

  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

function LocationDisplay() {
  const location = useLocation();

  return <div data-testid="current-location">{location.pathname}</div>;
}

describe('MobileNavigation component', () => {
  function renderNavigation(initialRoute = '/home', onCreatePost = vi.fn()) {
    return render(
      <MemoryRouter initialEntries={[initialRoute]}>
        <MobileNavigation onCreatePost={onCreatePost} />
        <LocationDisplay />
      </MemoryRouter>,
    );
  }

  it('renders the mobile navigation', () => {
    const { container } = renderNavigation();

    expect(container.querySelector('nav')).toHaveClass('mobile-navigation');
  });

  it('renders all five navigation buttons', () => {
    renderNavigation();

    expect(screen.getByRole('button', { name: 'Home' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Explore' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Create post' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Notifications' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Profile' })).toBeInTheDocument();
  });

  it('marks Home as active when the current route is the home route', () => {
    renderNavigation('/home');

    expect(screen.getByRole('button', { name: 'Home' })).toHaveClass('active');
  });

  it('does not mark Home as active on another route', () => {
    renderNavigation('/home/explore');

    expect(screen.getByRole('button', { name: 'Home' })).not.toHaveClass('active');
  });

  it('navigates to Home when Home is clicked', () => {
    renderNavigation();

    fireEvent.click(screen.getByRole('button', { name: 'Home' }));

    expect(mockNavigate).toHaveBeenCalledWith('/home');
  });

  it('navigates to Explore when Explore is clicked', () => {
    renderNavigation();

    fireEvent.click(screen.getByRole('button', { name: 'Explore' }));

    expect(mockNavigate).toHaveBeenCalledWith('/home/explore');
  });

  it('calls onCreatePost when Create post is clicked', () => {
    const onCreatePost = vi.fn();

    renderNavigation('/home', onCreatePost);

    fireEvent.click(screen.getByRole('button', { name: 'Create post' }));

    expect(onCreatePost).toHaveBeenCalledTimes(1);
  });

  it('navigates to Notifications when Notifications is clicked', () => {
    renderNavigation();

    fireEvent.click(screen.getByRole('button', { name: 'Notifications' }));

    expect(mockNavigate).toHaveBeenCalledWith('/home/notifications');
  });

  it('navigates to Profile when Profile is clicked', () => {
    renderNavigation();

    fireEvent.click(screen.getByRole('button', { name: 'Profile' }));

    expect(mockNavigate).toHaveBeenCalledWith('/home/profile');
  });
});
