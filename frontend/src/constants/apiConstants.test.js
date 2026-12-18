import { describe, it, expect } from 'vitest';

import { API_CONFIG, API_ENDPOINTS } from './apiConstants';

describe('API_CONFIG', () => {
  it('defines the correct base URL', () => {
    expect(API_CONFIG.BASE_URL).toBe('/api');
  });

  it('defines the correct timeout', () => {
    expect(API_CONFIG.TIMEOUT).toBe(15000);
  });

  it('defines the correct headers', () => {
    expect(API_CONFIG.HEADERS).toEqual({
      'Content-Type': 'application/json',
    });
  });
});

describe('API_ENDPOINTS', () => {
  it('defines the authentication endpoints', () => {
    expect(API_ENDPOINTS.LOGIN).toBe('/auth/login');
    expect(API_ENDPOINTS.REFRESH).toBe('/auth/refresh');
    expect(API_ENDPOINTS.LOGOUT).toBe('/auth/logout');
    expect(API_ENDPOINTS.CSRF).toBe('/auth/csrf');
  });

  it('defines the user endpoints', () => {
    expect(API_ENDPOINTS.REGISTER).toBe('/users/register');
    expect(API_ENDPOINTS.CURRENT_USER).toBe('/users/me');
    expect(API_ENDPOINTS.MY_PROFILE).toBe('/users/me/profile');
    expect(API_ENDPOINTS.MY_PROFILE_PICTURE).toBe('/users/me/profile/picture');
    expect(API_ENDPOINTS.USER_SUGGESTIONS).toBe('/users/suggestions');
  });

  it('defines the content endpoints', () => {
    expect(API_ENDPOINTS.POSTS).toBe('/posts');
    expect(API_ENDPOINTS.COMMENTS).toBe('/comments');
    expect(API_ENDPOINTS.LIKES).toBe('/likes');
  });

  it('defines the messaging endpoints', () => {
    expect(API_ENDPOINTS.CONVERSATIONS).toBe('/conversations');
    expect(API_ENDPOINTS.UNREAD_MESSAGES).toBe('/messages/unread/count');
  });

  it('constructs conversation message URLs correctly', () => {
    expect(API_ENDPOINTS.CONVERSATION_MESSAGES(123)).toBe('/conversations/123/messages');
  });

  it('constructs send message URLs correctly', () => {
    expect(API_ENDPOINTS.SEND_MESSAGE(123)).toBe('/conversations/123/messages');
  });

  it('constructs mark message read URLs correctly', () => {
    expect(API_ENDPOINTS.MARK_MESSAGE_READ(123, 456)).toBe('/conversations/123/messages/456/read');
  });

  it('constructs delete message URLs correctly', () => {
    expect(API_ENDPOINTS.DELETE_MESSAGE(123, 456)).toBe('/conversations/123/messages/456');
  });
});
