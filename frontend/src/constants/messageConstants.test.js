import { describe, it, expect } from 'vitest';

import {
  ERROR_MESSAGES,
  SUCCESS_MESSAGES,
  CONFIRM_MESSAGES,
  UI_MESSAGES,
} from './messageConstants';

describe('ERROR_MESSAGES', () => {
  it('defines authentication error messages', () => {
    expect(ERROR_MESSAGES.INVALID_CREDENTIALS).toBe('Invalid email or password.');

    expect(ERROR_MESSAGES.LOGIN_FAILED).toBe('Unable to login. Please try again.');

    expect(ERROR_MESSAGES.REGISTRATION_FAILED).toBe(
      'Unable to create your account. Please try again.',
    );

    expect(ERROR_MESSAGES.AUTHENTICATION_FAILED).toBe('Authentication failed.');
  });

  it('defines post error messages', () => {
    expect(ERROR_MESSAGES.POST_EMPTY).toBe('Please write something before publishing.');

    expect(ERROR_MESSAGES.POST_CREATE_FAILED).toBe(
      'Unable to publish your post. Please try again.',
    );

    expect(ERROR_MESSAGES.POST_UPDATE_FAILED).toBe('Unable to update your post.');

    expect(ERROR_MESSAGES.POST_DELETE_FAILED).toBe('Unable to delete your post.');

    expect(ERROR_MESSAGES.POST_LOAD_FAILED).toBe('Unable to load posts. Please try again.');
  });

  it('defines comment error messages', () => {
    expect(ERROR_MESSAGES.COMMENT_EMPTY).toBe('Please write a comment.');

    expect(ERROR_MESSAGES.COMMENT_CREATE_FAILED).toBe('Unable to publish your comment.');

    expect(ERROR_MESSAGES.COMMENT_UPDATE_FAILED).toBe('Unable to update comment.');

    expect(ERROR_MESSAGES.COMMENT_DELETE_FAILED).toBe('Unable to delete comment.');

    expect(ERROR_MESSAGES.COMMENT_LOAD_FAILED).toBe('Unable to load comments.');
  });

  it('defines profile error messages', () => {
    expect(ERROR_MESSAGES.PROFILE_UPDATE_FAILED).toBe('Failed to update your profile.');

    expect(ERROR_MESSAGES.FIRST_NAME_REQUIRED).toBe('First name is required.');

    expect(ERROR_MESSAGES.LAST_NAME_REQUIRED).toBe('Last name is required.');

    expect(ERROR_MESSAGES.INVALID_PROFILE_PICTURE_URL).toBe(
      'Profile picture URL must start with http:// or https://.',
    );
  });

  it('defines general error messages', () => {
    expect(ERROR_MESSAGES.SOMETHING_WENT_WRONG).toBe('Something went wrong. Please try again.');

    expect(ERROR_MESSAGES.UNAUTHORIZED).toBe('You are not authorized to perform this action.');
  });
});

describe('SUCCESS_MESSAGES', () => {
  it('defines success messages', () => {
    expect(SUCCESS_MESSAGES.ACCOUNT_CREATED).toBe('Account created successfully!');

    expect(SUCCESS_MESSAGES.PROFILE_UPDATED).toBe('Profile updated successfully!');

    expect(SUCCESS_MESSAGES.POST_CREATED).toBe('Post published successfully!');

    expect(SUCCESS_MESSAGES.POST_UPDATED).toBe('Post updated successfully!');

    expect(SUCCESS_MESSAGES.COMMENT_CREATED).toBe('Comment published successfully!');
  });
});

describe('CONFIRM_MESSAGES', () => {
  it('defines confirmation messages', () => {
    expect(CONFIRM_MESSAGES.LOGOUT).toBe('Are you sure you want to log out?');

    expect(CONFIRM_MESSAGES.DELETE_POST).toBe('Are you sure you want to delete this post?');

    expect(CONFIRM_MESSAGES.DELETE_COMMENT).toBe('Delete this comment?');
  });
});

describe('UI_MESSAGES', () => {
  it('defines loading messages', () => {
    expect(UI_MESSAGES.LOADING).toBe('Loading Connectly...');
    expect(UI_MESSAGES.LOADING_POSTS).toBe('Loading your community...');
  });

  it('defines empty state messages', () => {
    expect(UI_MESSAGES.NO_POSTS).toBe('There are no posts yet.');

    expect(UI_MESSAGES.NO_SUGGESTIONS).toBe('No suggestions available.');

    expect(UI_MESSAGES.NO_CONVERSATIONS).toBe('No conversations yet.');
  });

  it('defines notification and user messages', () => {
    expect(UI_MESSAGES.NO_NOTIFICATIONS).toBe("You're all caught up!");

    expect(UI_MESSAGES.USER_NOT_FOUND).toBe("This profile doesn't exist.");
  });
});
