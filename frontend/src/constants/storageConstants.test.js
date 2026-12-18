import { describe, it, expect } from 'vitest';

import { STORAGE_KEYS } from './storageConstants';

describe('STORAGE_KEYS', () => {
  it('defines the authentication token key', () => {
    expect(STORAGE_KEYS.AUTH_TOKEN).toBe('connectly_token');
  });

  it('defines the theme storage key', () => {
    expect(STORAGE_KEYS.THEME).toBe('connectly-theme');
  });
});
