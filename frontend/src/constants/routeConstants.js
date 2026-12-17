export const ROUTES = {
  // Public routes
  PUBLIC_HOME: '/',
  LOGIN: '/login',
  REGISTER: '/register',

  // Onboarding
  PROFILE_SETUP: '/profile-setup',

  // Authenticated routes
  HOME: '/home',
  EXPLORE: '/home/explore',
  NOTIFICATIONS: '/home/notifications',
  MESSAGES: '/home/messages',

  PROFILE: '/home/profile',
  SETTINGS: '/home/settings',

  ABOUT: '/home/about',
  HELP: '/home/help',
  PRIVACY: '/home/privacy',
  TERMS: '/home/terms',
};

export const getProfileRoute = (username) => {
  return `${ROUTES.PROFILE}/${encodeURIComponent(username)}`;
};
