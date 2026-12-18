import { describe, it, expect } from 'vitest';
import { getInitials } from './userUtils';

describe('getInitials', () => {
  it('returns initials from first and last names', () => {
    expect(getInitials('John', 'Doe')).toBe('JD');
  });

  it('converts initials to uppercase', () => {
    expect(getInitials('john', 'doe')).toBe('JD');
  });

  it('returns the first initial when last name is missing', () => {
    expect(getInitials('John', '')).toBe('J');
  });

  it('returns the last initial when first name is missing', () => {
    expect(getInitials('', 'Doe')).toBe('D');
  });

  it('returns U when both names are empty', () => {
    expect(getInitials('', '')).toBe('U');
  });

  it('returns U when both names are null', () => {
    expect(getInitials(null, null)).toBe('U');
  });

  it('returns U when both names are undefined', () => {
    expect(getInitials(undefined, undefined)).toBe('U');
  });

  it('handles null first name', () => {
    expect(getInitials(null, 'Doe')).toBe('D');
  });

  it('handles undefined last name', () => {
    expect(getInitials('John', undefined)).toBe('J');
  });

  it('handles lowercase single-character names', () => {
    expect(getInitials('j', 'd')).toBe('JD');
  });

  it('handles names with leading spaces', () => {
    expect(getInitials(' John', ' Doe')).toBe('  ');
  });
});
