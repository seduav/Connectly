import { describe, it, expect } from 'vitest';

import { ROUTES, getProfileRoute } from './routeConstants';

describe('ROUTES', () => {
  it('defines public routes', () => {
    expect(ROUTES.PUBLIC_HOME).toBe('/');
    expect(ROUTES.LOGIN).toBe('/login');
    expect(ROUTES.REGISTER).toBe('/register');
  });

  it('defines onboarding routes', () => {
    expect(ROUTES.PROFILE_SETUP).toBe('/profile-setup');
  });

  it('defines authenticated routes', () => {
    expect(ROUTES.HOME).toBe('/home');
    expect(ROUTES.EXPLORE).toBe('/home/explore');
    expect(ROUTES.NOTIFICATIONS).toBe('/home/notifications');
    expect(ROUTES.MESSAGES).toBe('/home/messages');
  });

  it('defines profile and settings routes', () => {
    expect(ROUTES.PROFILE).toBe('/home/profile');
    expect(ROUTES.SETTINGS).toBe('/home/settings');
  });

  it('defines informational routes', () => {
    expect(ROUTES.ABOUT).toBe('/home/about');
    expect(ROUTES.HELP).toBe('/home/help');
    expect(ROUTES.PRIVACY).toBe('/home/privacy');
    expect(ROUTES.TERMS).toBe('/home/terms');
  });
});

describe('getProfileRoute', () => {
  it('creates a profile route using the username', () => {
    expect(getProfileRoute('john')).toBe('/home/profile/john');
  });

  it('encodes special characters in usernames', () => {
    expect(getProfileRoute('john doe')).toBe('/home/profile/john%20doe');
  });

  it('encodes reserved URL characters', () => {
    expect(getProfileRoute('john/doe')).toBe('/home/profile/john%2Fdoe');
  });

  it('handles usernames containing Unicode characters', () => {
    expect(getProfileRoute('josé')).toBe('/home/profile/jos%C3%A9');
  });
});
