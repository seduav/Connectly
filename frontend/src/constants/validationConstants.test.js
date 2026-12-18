import { describe, it, expect } from 'vitest';

import { VALIDATION, VALIDATION_PATTERNS } from './validationConstants';

describe('VALIDATION', () => {
  it('defines username length limits', () => {
    expect(VALIDATION.USERNAME.MIN_LENGTH).toBe(3);
    expect(VALIDATION.USERNAME.MAX_LENGTH).toBe(30);
  });

  it('defines password length limits', () => {
    expect(VALIDATION.PASSWORD.MIN_LENGTH).toBe(8);
    expect(VALIDATION.PASSWORD.MAX_LENGTH).toBe(72);
  });

  it('defines email length limits', () => {
    expect(VALIDATION.EMAIL.MAX_LENGTH).toBe(100);
  });

  it('defines name length limits', () => {
    expect(VALIDATION.NAME.MIN_LENGTH).toBe(1);
    expect(VALIDATION.NAME.MAX_LENGTH).toBe(50);
  });

  it('defines bio length limits', () => {
    expect(VALIDATION.BIO.MAX_LENGTH).toBe(500);
  });

  it('defines post length limits', () => {
    expect(VALIDATION.POST.MIN_LENGTH).toBe(1);
    expect(VALIDATION.POST.MAX_LENGTH).toBe(5000);
  });

  it('defines comment length limits', () => {
    expect(VALIDATION.COMMENT.MIN_LENGTH).toBe(1);
    expect(VALIDATION.COMMENT.MAX_LENGTH).toBe(1000);
  });

  it('defines profile picture URL length limits', () => {
    expect(VALIDATION.PROFILE_PICTURE_URL.MAX_LENGTH).toBe(500);
  });
});

describe('VALIDATION_PATTERNS', () => {
  it('accepts HTTP URLs', () => {
    expect(VALIDATION_PATTERNS.HTTP_URL.test('http://example.com')).toBe(true);
  });

  it('accepts HTTPS URLs', () => {
    expect(VALIDATION_PATTERNS.HTTP_URL.test('https://example.com')).toBe(true);
  });

  it('accepts URLs regardless of protocol letter casing', () => {
    expect(VALIDATION_PATTERNS.HTTP_URL.test('HTTPS://example.com')).toBe(true);
  });

  it('rejects URLs without HTTP or HTTPS protocols', () => {
    expect(VALIDATION_PATTERNS.HTTP_URL.test('ftp://example.com')).toBe(false);

    expect(VALIDATION_PATTERNS.HTTP_URL.test('example.com')).toBe(false);
  });

  it('rejects empty strings', () => {
    expect(VALIDATION_PATTERNS.HTTP_URL.test('')).toBe(false);
  });
});
