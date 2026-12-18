import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import RightSidebar from './RightSidebar';

function renderSidebar(props = {}) {
  const defaultProps = {
    user: {
      username: 'johndoe',
      firstName: 'John',
      lastName: 'Doe',
    },
    suggestions: [],
  };

  return render(
    <MemoryRouter>
      <RightSidebar {...defaultProps} {...props} />
    </MemoryRouter>,
  );
}

describe('RightSidebar', () => {
  describe('Rendering', () => {
    it('renders the current user information', () => {
      renderSidebar();

      expect(screen.getByText('johndoe')).toBeInTheDocument();
      expect(screen.getByText('John Doe')).toBeInTheDocument();
    });

    it('renders the suggested users heading', () => {
      renderSidebar();

      expect(screen.getByText('Suggested for you')).toBeInTheDocument();
    });

    it('renders the See all link', () => {
      renderSidebar();

      expect(screen.getByRole('link', { name: 'See all' })).toBeInTheDocument();
    });

    it('renders the community card', () => {
      renderSidebar();

      expect(screen.getByText('Good things grow together.')).toBeInTheDocument();
    });

    it('renders the community description', () => {
      renderSidebar();

      expect(screen.getByText(/Share your moments, find your people/)).toBeInTheDocument();
    });

    it('renders the empty suggestions message', () => {
      renderSidebar();

      expect(screen.getByText('No suggestions available.')).toBeInTheDocument();
    });
  });

  describe('Current user', () => {
    it('links the current user to their profile', () => {
      renderSidebar();

      expect(screen.getByRole('link', { name: /johndoe/i })).toHaveAttribute(
        'href',
        '/home/profile/johndoe',
      );
    });

    it('uses the default avatar initials when names are missing', () => {
      renderSidebar({
        user: {
          username: 'johndoe',
        },
      });

      expect(screen.getAllByText('U').length).toBeGreaterThan(0);
    });
  });

  describe('Suggested users', () => {
    const suggestions = [
      {
        username: 'janedoe',
        firstName: 'Jane',
        lastName: 'Doe',
      },
      {
        username: 'johnsmith',
        firstName: 'John',
        lastName: 'Smith',
      },
    ];

    it('renders all suggested users', () => {
      renderSidebar({ suggestions });

      expect(screen.getByText('janedoe')).toBeInTheDocument();
      expect(screen.getByText('johnsmith')).toBeInTheDocument();
    });

    it('renders suggested users full names', () => {
      renderSidebar({ suggestions });

      expect(screen.getByText('Jane Doe')).toBeInTheDocument();
      expect(screen.getByText('John Smith')).toBeInTheDocument();
    });

    it('links suggested users to their profiles', () => {
      renderSidebar({ suggestions });

      expect(screen.getByRole('link', { name: /janedoe/i })).toHaveAttribute(
        'href',
        '/home/profile/janedoe',
      );
    });

    it('limits suggestions to 10 users', () => {
      const manySuggestions = Array.from({ length: 12 }, (_, index) => ({
        username: `user${index}`,
        firstName: `First${index}`,
        lastName: `Last${index}`,
      }));

      renderSidebar({ suggestions: manySuggestions });

      expect(screen.getByText('user9')).toBeInTheDocument();
      expect(screen.queryByText('user10')).not.toBeInTheDocument();
      expect(screen.queryByText('user11')).not.toBeInTheDocument();
    });

    it('uses provided initials when available', () => {
      renderSidebar({
        suggestions: [
          {
            username: 'janedoe',
            firstName: 'Jane',
            lastName: 'Doe',
            initials: 'JD',
          },
        ],
      });

      expect(screen.getAllByText('JD').length).toBeGreaterThan(0);
    });
  });

  describe('Follow functionality', () => {
    const suggestions = [
      {
        username: 'janedoe',
        firstName: 'Jane',
        lastName: 'Doe',
      },
    ];

    it('displays Follow initially', () => {
      renderSidebar({ suggestions });

      expect(screen.getByRole('button', { name: 'Follow' })).toBeInTheDocument();
    });

    it('changes Follow to Following when clicked', () => {
      renderSidebar({ suggestions });

      fireEvent.click(screen.getByRole('button', { name: 'Follow' }));

      expect(screen.getByRole('button', { name: 'Following' })).toBeInTheDocument();
    });

    it('changes Following back to Follow when clicked again', () => {
      renderSidebar({ suggestions });

      fireEvent.click(screen.getByRole('button', { name: 'Follow' }));
      fireEvent.click(screen.getByRole('button', { name: 'Following' }));

      expect(screen.getByRole('button', { name: 'Follow' })).toBeInTheDocument();
    });

    it('maintains separate follow states for different users', () => {
      renderSidebar({
        suggestions: [
          ...suggestions,
          {
            username: 'johnsmith',
            firstName: 'John',
            lastName: 'Smith',
          },
        ],
      });

      const followButtons = screen.getAllByRole('button', {
        name: 'Follow',
      });

      fireEvent.click(followButtons[0]);

      expect(screen.getByRole('button', { name: 'Following' })).toBeInTheDocument();

      expect(screen.getAllByRole('button', { name: 'Follow' })).toHaveLength(1);
    });
  });
});
