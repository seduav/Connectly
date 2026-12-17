export const API_CONFIG = {
  BASE_URL: '/api',
  TIMEOUT: 15000,
  HEADERS: {
    'Content-Type': 'application/json',
  },
};

export const API_ENDPOINTS = {
  LOGIN: '/auth/login',
  REFRESH: '/auth/refresh',
  LOGOUT: '/auth/logout',
  CSRF: '/auth/csrf',

  REGISTER: '/users/register',
  CURRENT_USER: '/users/me',
  MY_PROFILE: '/users/me/profile',
  MY_PROFILE_PICTURE: '/users/me/profile/picture',
  USER_SUGGESTIONS: '/users/suggestions',

  POSTS: '/posts',
  COMMENTS: '/comments',
  LIKES: '/likes',

  CONVERSATIONS: '/conversations',
  CONVERSATION_MESSAGES: (id) => `/conversations/${id}/messages`,
  SEND_MESSAGE: (id) => `/conversations/${id}/messages`,
  MARK_MESSAGE_READ: (conversationId, messageId) =>
    `/conversations/${conversationId}/messages/${messageId}/read`,
  DELETE_MESSAGE: (conversationId, messageId) =>
    `/conversations/${conversationId}/messages/${messageId}`,
  UNREAD_MESSAGES: '/messages/unread/count',
};
