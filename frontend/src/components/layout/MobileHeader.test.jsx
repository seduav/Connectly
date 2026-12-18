import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

import MobileHeader from './MobileHeader';

describe('MobileHeader component', () => {
  it('renders the mobile header', () => {
    const { container } = render(<MobileHeader darkMode={false} setDarkMode={vi.fn()} />);

    expect(container.querySelector('header')).toBeInTheDocument();
    expect(container.querySelector('header')).toHaveClass('mobile-header');
  });

  it('renders the Connectly brand', () => {
    render(<MobileHeader darkMode={false} setDarkMode={vi.fn()} />);

    expect(screen.getByText('connectly')).toBeInTheDocument();
    expect(screen.getByText('c.')).toBeInTheDocument();
  });

  it('renders the moon icon when dark mode is disabled', () => {
    render(<MobileHeader darkMode={false} setDarkMode={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'Toggle theme' })).toHaveTextContent('☾');
  });

  it('renders the sun icon when dark mode is enabled', () => {
    render(<MobileHeader darkMode={true} setDarkMode={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'Toggle theme' })).toHaveTextContent('☀');
  });

  it('calls setDarkMode with true when dark mode is disabled', () => {
    const setDarkMode = vi.fn();

    render(<MobileHeader darkMode={false} setDarkMode={setDarkMode} />);

    fireEvent.click(screen.getByRole('button', { name: 'Toggle theme' }));

    expect(setDarkMode).toHaveBeenCalledWith(true);
  });

  it('calls setDarkMode with false when dark mode is enabled', () => {
    const setDarkMode = vi.fn();

    render(<MobileHeader darkMode={true} setDarkMode={setDarkMode} />);

    fireEvent.click(screen.getByRole('button', { name: 'Toggle theme' }));

    expect(setDarkMode).toHaveBeenCalledWith(false);
  });

  it('renders an accessible theme toggle button', () => {
    render(<MobileHeader darkMode={false} setDarkMode={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'Toggle theme' })).toBeInTheDocument();
  });
});
