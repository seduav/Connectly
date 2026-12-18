import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import LoginRequiredModal from './LoginRequiredModal';

import { ROUTES } from '../../constants/routeConstants';

describe('LoginRequiredModal', () => {
  const renderModal = (props = {}) => {
    const defaultProps = {
      isOpen: true,
      onClose: vi.fn(),
      action: 'perform this action',
    };

    return render(
      <MemoryRouter>
        <LoginRequiredModal {...defaultProps} {...props} />
      </MemoryRouter>,
    );
  };

  it('does not render when isOpen is false', () => {
    renderModal({ isOpen: false });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('renders when isOpen is true', () => {
    renderModal();

    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('renders the correct heading', () => {
    renderModal();

    expect(
      screen.getByRole('heading', {
        name: 'Join the conversation!',
      }),
    ).toBeInTheDocument();
  });

  it('renders the default action in the description', () => {
    renderModal();

    expect(
      screen.getByText(/You need to be logged in to perform this action\./),
    ).toBeInTheDocument();
  });

  it('renders a custom action in the description', () => {
    renderModal({ action: 'like this post' });

    expect(screen.getByText(/You need to be logged in to like this post\./)).toBeInTheDocument();
  });

  it('renders the community description', () => {
    renderModal();

    expect(
      screen.getByText(/Sign in or create an account to connect with the Connectly community\./),
    ).toBeInTheDocument();
  });

  it('renders the login navigation link', () => {
    renderModal();

    const loginLink = screen.getByRole('link', {
      name: 'Sign in',
    });

    expect(loginLink).toBeInTheDocument();
    expect(loginLink).toHaveAttribute('href', ROUTES.LOGIN);
  });

  it('renders the registration navigation link', () => {
    renderModal();

    const registerLink = screen.getByRole('link', {
      name: 'Create account',
    });

    expect(registerLink).toBeInTheDocument();
    expect(registerLink).toHaveAttribute('href', ROUTES.REGISTER);
  });

  it('calls onClose when the close button is clicked', () => {
    const onClose = vi.fn();

    renderModal({ onClose });

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Close dialog',
      }),
    );

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('calls onClose when the overlay is clicked', () => {
    const onClose = vi.fn();

    const { container } = renderModal({ onClose });

    fireEvent.click(container.querySelector('.login-modal-overlay'));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('calls onClose when Maybe later is clicked', () => {
    const onClose = vi.fn();

    renderModal({ onClose });

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Maybe later',
      }),
    );

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('does not close when clicking inside the modal', () => {
    const onClose = vi.fn();

    renderModal({ onClose });

    fireEvent.click(screen.getByRole('dialog'));

    expect(onClose).not.toHaveBeenCalled();
  });

  it('has the correct dialog accessibility attributes', () => {
    renderModal();

    const dialog = screen.getByRole('dialog');

    expect(dialog).toHaveAttribute('aria-modal', 'true');

    expect(dialog).toHaveAttribute('aria-labelledby', 'login-modal-title');
  });

  it('renders the close button with an accessible label', () => {
    renderModal();

    expect(
      screen.getByRole('button', {
        name: 'Close dialog',
      }),
    ).toBeInTheDocument();
  });
});
