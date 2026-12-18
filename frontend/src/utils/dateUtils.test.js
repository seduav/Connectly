import { describe, it, expect } from 'vitest';
import { formatPostDate, hasBeenEdited } from './dateUtils';

describe('formatPostDate', () => {
  it.each([null, undefined, ''])('returns an empty string for missing date: %s', (date) => {
    expect(formatPostDate(date)).toBe('');
  });

  it('returns an empty string for an invalid date', () => {
    expect(formatPostDate('invalid-date')).toBe('');
  });

  it('formats a valid date string', () => {
    const date = '2025-06-15T10:30:00.000Z';

    const expected = new Date(date).toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    });

    expect(formatPostDate(date)).toBe(expected);
  });

  it('accepts a JavaScript Date object', () => {
    const date = new Date('2025-06-15T10:30:00.000Z');

    const expected = date.toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    });

    expect(formatPostDate(date)).toBe(expected);
  });
});

describe('hasBeenEdited', () => {
  it.each([
    [null, '2025-06-15T10:30:00Z'],
    ['2025-06-15T10:00:00Z', null],
    [undefined, '2025-06-15T10:30:00Z'],
    ['2025-06-15T10:00:00Z', undefined],
    ['', '2025-06-15T10:30:00Z'],
    ['2025-06-15T10:00:00Z', ''],
  ])('returns false when a timestamp is missing', (createdAt, updatedAt) => {
    expect(hasBeenEdited(createdAt, updatedAt)).toBe(false);
  });

  it('returns false when the creation timestamp is invalid', () => {
    expect(hasBeenEdited('invalid-date', '2025-06-15T10:30:00Z')).toBe(false);
  });

  it('returns false when the update timestamp is invalid', () => {
    expect(hasBeenEdited('2025-06-15T10:00:00Z', 'invalid-date')).toBe(false);
  });

  it('returns false when timestamps are identical', () => {
    const date = '2025-06-15T10:00:00Z';

    expect(hasBeenEdited(date, date)).toBe(false);
  });

  it('returns false when the update timestamp is earlier', () => {
    expect(hasBeenEdited('2025-06-15T10:30:00Z', '2025-06-15T10:00:00Z')).toBe(false);
  });

  it('returns true when the update timestamp is later', () => {
    expect(hasBeenEdited('2025-06-15T10:00:00Z', '2025-06-15T10:30:00Z')).toBe(true);
  });
});
