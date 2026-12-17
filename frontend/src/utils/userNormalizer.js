import { API_CONFIG } from '../constants/apiConstants';

function normalizeUser(user) {
  if (!user) return null;

  // Support both direct and nested backend profile responses.
  const profile = user.profile || {};

  const id = user.id ?? null;

  const profilePictureUrl =
    user.profilePictureUrl ??
    profile.profilePictureUrl ??
    (id && (user.profilePictureAvailable ?? profile.profilePictureAvailable)
      ? `${API_CONFIG.BASE_URL}/users/${id}/profile/picture`
      : null);

  const profilePictureAvailable =
    Boolean(profilePictureUrl) ||
    Boolean(user.profilePictureAvailable) ||
    Boolean(profile.profilePictureAvailable);

  return {
    ...user,

    id,
    username: user.username ?? null,
    email: user.email ?? null,
    role: user.role ?? null,

    firstName: user.firstName ?? profile.firstName ?? '',
    lastName: user.lastName ?? profile.lastName ?? '',
    bio: user.bio ?? profile.bio ?? '',

    profilePictureUrl,
    profilePictureAvailable,

    dateOfBirth: user.dateOfBirth ?? profile.dateOfBirth ?? null,
  };
}

function normalizeUsers(users) {
  if (!Array.isArray(users)) return [];

  return users.map(normalizeUser).filter(Boolean);
}

export { normalizeUser, normalizeUsers };
