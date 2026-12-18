import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect } from 'vitest';

import Avatar from './Avatar';

describe('Avatar component', () => {
  describe('Initial rendering', () => {
    it('renders the supplied initials', () => {
      render(<Avatar initials="JD" />);

      expect(screen.getByText('JD')).toBeInTheDocument();
    });

    it('renders a question mark when initials are missing', () => {
      render(<Avatar />);

      expect(screen.getByText('?')).toBeInTheDocument();
    });

    it('renders a question mark when initials are empty', () => {
      render(<Avatar initials="" />);

      expect(screen.getByText('?')).toBeInTheDocument();
    });
  });

  describe('Colour styling', () => {
    it('uses lavender as the default colour', () => {
      const { container } = render(<Avatar initials="JD" />);

      expect(container.firstChild).toHaveClass('avatar-lavender');
    });

    it('applies a custom colour', () => {
      const { container } = render(<Avatar initials="JD" color="blue" />);

      expect(container.firstChild).toHaveClass('avatar-blue');
    });
  });

  describe('Size styling', () => {
    it('uses normal as the default size', () => {
      const { container } = render(<Avatar initials="JD" />);

      expect(container.firstChild).toHaveClass('avatar-normal');
    });

    it('applies a custom size', () => {
      const { container } = render(<Avatar initials="JD" size="large" />);

      expect(container.firstChild).toHaveClass('avatar-large');
    });
  });

  describe('Profile picture', () => {
    it('displays the profile picture when a URL is provided', () => {
      render(<Avatar initials="JD" profilePictureUrl="/images/profile.jpg" />);

      const image = screen.getByRole('img', { name: 'Profile' });

      expect(image).toBeInTheDocument();
      expect(image).toHaveAttribute('src', '/images/profile.jpg');
      expect(image).toHaveClass('avatar-image');

      expect(screen.queryByText('JD')).not.toBeInTheDocument();
    });

    it('falls back to initials when the profile picture fails to load', () => {
      render(<Avatar initials="JD" profilePictureUrl="/images/profile.jpg" />);

      fireEvent.error(screen.getByRole('img', { name: 'Profile' }));

      expect(screen.queryByRole('img')).not.toBeInTheDocument();
      expect(screen.getByText('JD')).toBeInTheDocument();
    });

    it('uses a new profile picture URL after the previous image fails', () => {
      const { rerender } = render(
        <Avatar initials="JD" profilePictureUrl="/images/old-profile.jpg" />,
      );

      fireEvent.error(screen.getByRole('img', { name: 'Profile' }));

      rerender(<Avatar initials="JD" profilePictureUrl="/images/new-profile.jpg" />);

      expect(screen.getByRole('img', { name: 'Profile' })).toHaveAttribute(
        'src',
        '/images/new-profile.jpg',
      );

      expect(screen.queryByText('JD')).not.toBeInTheDocument();
    });
  });
});
