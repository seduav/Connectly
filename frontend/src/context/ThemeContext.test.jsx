import { describe, it, expect, vi } from 'vitest';

import { render, screen } from '@testing-library/react';
import { useContext } from 'react';

import { ThemeContext } from './ThemeContext';

function ThemeConsumer() {
  const theme = useContext(ThemeContext);

  return <div data-testid="theme">{theme ? theme.theme : 'No theme'}</div>;
}

describe('ThemeContext', () => {
  it('has null as its default value', () => {
    render(<ThemeConsumer />);

    expect(screen.getByTestId('theme')).toHaveTextContent('No theme');
  });

  it('provides theme value to consumers', () => {
    const mockTheme = {
      theme: 'dark',
      toggleTheme: vi.fn(),
    };

    render(
      <ThemeContext.Provider value={mockTheme}>
        <ThemeConsumer />
      </ThemeContext.Provider>,
    );

    expect(screen.getByTestId('theme')).toHaveTextContent('dark');
  });

  it('provides light theme to consumers', () => {
    const mockTheme = {
      theme: 'light',
      toggleTheme: vi.fn(),
    };

    render(
      <ThemeContext.Provider value={mockTheme}>
        <ThemeConsumer />
      </ThemeContext.Provider>,
    );

    expect(screen.getByTestId('theme')).toHaveTextContent('light');
  });
});
