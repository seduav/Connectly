import { describe, it, expect } from 'vitest';
import { getErrorMessage } from './errorUtils';

describe('getErrorMessage', () => {
  it('returns the response message when available', () => {
    const error = {
      response: {
        data: {
          message: 'Invalid credentials',
        },
      },
    };

    expect(getErrorMessage(error, 'Something went wrong')).toBe('Invalid credentials');
  });

  it('returns the response error when message is unavailable', () => {
    const error = {
      response: {
        data: {
          error: 'User not found',
        },
      },
    };

    expect(getErrorMessage(error, 'Something went wrong')).toBe('User not found');
  });

  it('prioritizes message over error', () => {
    const error = {
      response: {
        data: {
          message: 'Primary message',
          error: 'Secondary error',
        },
      },
    };

    expect(getErrorMessage(error, 'Fallback')).toBe('Primary message');
  });

  it('returns fallback when response is unavailable', () => {
    expect(getErrorMessage({}, 'Something went wrong')).toBe('Something went wrong');
  });

  it('returns fallback when response data is unavailable', () => {
    const error = {
      response: {},
    };

    expect(getErrorMessage(error, 'Something went wrong')).toBe('Something went wrong');
  });

  it('returns fallback when neither message nor error exists', () => {
    const error = {
      response: {
        data: {},
      },
    };

    expect(getErrorMessage(error, 'Unexpected error')).toBe('Unexpected error');
  });

  it('returns fallback when response message and error are empty', () => {
    const error = {
      response: {
        data: {
          message: '',
          error: '',
        },
      },
    };

    expect(getErrorMessage(error, 'Default error')).toBe('Default error');
  });
});
