import { describe, it, expect } from 'vitest';

import { APP_CONFIG, THEMES, USER_ROLES, ACCOUNT_STATUS } from './appConstants';

describe('APP_CONFIG', () => {
  it('defines the correct application information', () => {
    expect(APP_CONFIG.NAME).toBe('Connectly');
    expect(APP_CONFIG.COPYRIGHT_YEAR).toBe(2026);
    expect(APP_CONFIG.DEFAULT_PAGE_TITLE).toBe('Connectly');
  });

  it('defines the default theme', () => {
    expect(APP_CONFIG.DEFAULT_THEME).toBe('light');
  });

  it('defines the default avatar initials', () => {
    expect(APP_CONFIG.DEFAULT_AVATAR_INITIALS).toBe('U');
  });

  it('defines the correct content length limits', () => {
    expect(APP_CONFIG.MAX_POST_LENGTH).toBe(5000);
    expect(APP_CONFIG.MAX_COMMENT_LENGTH).toBe(1000);
    expect(APP_CONFIG.MAX_BIO_LENGTH).toBe(500);
  });
});

describe('THEMES', () => {
  it('defines the supported themes', () => {
    expect(THEMES).toEqual({
      LIGHT: 'light',
      DARK: 'dark',
    });
  });
});

describe('USER_ROLES', () => {
  it('defines the supported user roles', () => {
    expect(USER_ROLES).toEqual({
      USER: 'USER',
      ADMIN: 'ADMIN',
    });
  });
});

describe('ACCOUNT_STATUS', () => {
  it('defines the supported account statuses', () => {
    expect(ACCOUNT_STATUS).toEqual({
      ACTIVE: 'Active',
      DISABLED: 'Disabled',
    });
  });
});
