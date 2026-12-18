import { describe, it, expect } from 'vitest';
import { normalizeUser, normalizeUsers } from './userNormalizer';
import { API_CONFIG } from '../constants/apiConstants';

describe('normalizeUser', () => {
  it('returns null when user is null or undefined', () => {
    expect(normalizeUser(null)).toBeNull();
    expect(normalizeUser(undefined)).toBeNull();
  });

  it('normalizes a user with all fields present', () => {
    const user = {
      id: 1,
      username: 'johndoe',
      email: 'john@example.com',
      role: 'USER',
      firstName: 'John',
      lastName: 'Doe',
      bio: 'Software developer',
      profilePictureUrl: 'https://example.com/profile.jpg',
      profilePictureAvailable: true,
      dateOfBirth: '1995-05-15',
    };

    expect(normalizeUser(user)).toEqual({
      ...user,
      profilePictureAvailable: true,
    });
  });

  it('provides default values for missing fields', () => {
    expect(normalizeUser({})).toEqual({
      id: null,
      username: null,
      email: null,
      role: null,
      firstName: '',
      lastName: '',
      bio: '',
      profilePictureUrl: null,
      profilePictureAvailable: false,
      dateOfBirth: null,
    });
  });

  it('normalizes fields from a nested profile object', () => {
    const user = {
      id: 2,
      profile: {
        firstName: 'Jane',
        lastName: 'Smith',
        bio: 'Designer',
        profilePictureUrl: 'https://example.com/jane.jpg',
        profilePictureAvailable: true,
        dateOfBirth: '1998-08-20',
      },
    };

    const result = normalizeUser(user);

    expect(result.firstName).toBe('Jane');
    expect(result.lastName).toBe('Smith');
    expect(result.bio).toBe('Designer');
    expect(result.profilePictureUrl).toBe('https://example.com/jane.jpg');
    expect(result.profilePictureAvailable).toBe(true);
    expect(result.dateOfBirth).toBe('1998-08-20');
  });

  it('prioritizes direct user fields over nested profile fields', () => {
    const user = {
      id: 3,
      firstName: 'Direct',
      lastName: 'User',
      bio: 'Direct bio',
      profile: {
        firstName: 'Nested',
        lastName: 'Profile',
        bio: 'Nested bio',
      },
    };

    const result = normalizeUser(user);

    expect(result.firstName).toBe('Direct');
    expect(result.lastName).toBe('User');
    expect(result.bio).toBe('Direct bio');
  });

  it('preserves additional user properties', () => {
    const user = {
      id: 4,
      username: 'alex',
      customField: 'custom value',
      isActive: true,
    };

    const result = normalizeUser(user);

    expect(result.customField).toBe('custom value');
    expect(result.isActive).toBe(true);
  });

  it('generates a profile picture URL when a picture is available', () => {
    const user = {
      id: 5,
      profilePictureAvailable: true,
    };

    const result = normalizeUser(user);

    expect(result.profilePictureUrl).toBe(`${API_CONFIG.BASE_URL}/users/5/profile/picture`);
    expect(result.profilePictureAvailable).toBe(true);
  });

  it('generates a profile picture URL from nested profile availability', () => {
    const user = {
      id: 6,
      profile: {
        profilePictureAvailable: true,
      },
    };

    const result = normalizeUser(user);

    expect(result.profilePictureUrl).toBe(`${API_CONFIG.BASE_URL}/users/6/profile/picture`);
    expect(result.profilePictureAvailable).toBe(true);
  });

  it('does not generate a picture URL when the user has no ID', () => {
    const user = {
      profilePictureAvailable: true,
    };

    const result = normalizeUser(user);

    expect(result.profilePictureUrl).toBeNull();
    expect(result.profilePictureAvailable).toBe(true);
  });

  it('prioritizes the direct profile picture URL', () => {
    const user = {
      id: 7,
      profilePictureUrl: 'https://example.com/direct.jpg',
      profile: {
        profilePictureUrl: 'https://example.com/nested.jpg',
      },
    };

    expect(normalizeUser(user).profilePictureUrl).toBe('https://example.com/direct.jpg');
  });

  it('uses the nested profile picture URL when the direct URL is null', () => {
    const user = {
      id: 8,
      profilePictureUrl: null,
      profile: {
        profilePictureUrl: 'https://example.com/nested.jpg',
      },
    };

    expect(normalizeUser(user).profilePictureUrl).toBe('https://example.com/nested.jpg');
  });

  it('sets profilePictureAvailable to true when a picture URL exists', () => {
    const user = {
      id: 9,
      profilePictureUrl: 'https://example.com/picture.jpg',
    };

    expect(normalizeUser(user).profilePictureAvailable).toBe(true);
  });
});

describe('normalizeUsers', () => {
  it('returns an empty array for non-array input', () => {
    expect(normalizeUsers(null)).toEqual([]);
    expect(normalizeUsers(undefined)).toEqual([]);
    expect(normalizeUsers({})).toEqual([]);
    expect(normalizeUsers('users')).toEqual([]);
  });

  it('returns an empty array for an empty array', () => {
    expect(normalizeUsers([])).toEqual([]);
  });

  it('normalizes an array of users', () => {
    const users = [
      { id: 1, username: 'john' },
      { id: 2, username: 'jane' },
    ];

    expect(normalizeUsers(users)).toEqual([
      expect.objectContaining({
        id: 1,
        username: 'john',
      }),
      expect.objectContaining({
        id: 2,
        username: 'jane',
      }),
    ]);
  });

  it('filters null and undefined users from the array', () => {
    const users = [{ id: 1, username: 'john' }, null, undefined, { id: 2, username: 'jane' }];

    const result = normalizeUsers(users);

    expect(result).toHaveLength(2);
    expect(result[0].username).toBe('john');
    expect(result[1].username).toBe('jane');
  });

  it('preserves the original array order', () => {
    const users = [
      { id: 3, username: 'charlie' },
      { id: 1, username: 'alice' },
      { id: 2, username: 'bob' },
    ];

    const result = normalizeUsers(users);

    expect(result.map((user) => user.username)).toEqual(['charlie', 'alice', 'bob']);
  });
});
