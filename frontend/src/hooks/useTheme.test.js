import { describe, it, expect } from 'vitest';

import { renderHook } from '@testing-library/react';

import { useTheme } from './useTheme';

describe('useTheme', () => {
  it('throws an error when used outside ThemeProvider', () => {
    expect(() => renderHook(() => useTheme())).toThrow(
      'useTheme must be used within ThemeProvider',
    );
  });
});
