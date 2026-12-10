import { useCallback, useEffect, useRef, useState } from 'react';

import { AuthContext } from './AuthContext';
import { useBackend } from '../hooks/useBackend';
import authService from '../services/authService';

import { STORAGE_KEYS } from '../constants/storageConstants';
import { ERROR_MESSAGES } from '../constants/messages';

function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const loadUserRequest = useRef(null);

  const { isAvailable, availabilityRevision } = useBackend();

  const logout = useCallback(() => {
    authService.logout();

    setUser(null);
    setIsAuthenticated(false);
  }, []);

  const loadUser = useCallback(async () => {
    const token = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);

    if (!token) {
      setUser(null);
      setIsAuthenticated(false);
      return null;
    }

    if (loadUserRequest.current) {
      return loadUserRequest.current;
    }

    const request = (async () => {
      try {
        const currentUser = await authService.getCurrentUser();

        if (localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN) !== token) {
          return null;
        }

        setUser(currentUser);
        setIsAuthenticated(true);

        return currentUser;
      } catch (error) {
        console.error('Unable to load authenticated user:', error);

        if (error.response?.status === 401) {
          logout();
        }

        throw error;
      }
    })();

    loadUserRequest.current = request;

    try {
      return await request;
    } finally {
      if (loadUserRequest.current === request) {
        loadUserRequest.current = null;
      }
    }
  }, [logout]);

  // Initial authentication.
  useEffect(() => {
    let mounted = true;

    async function initializeAuth() {
      try {
        await loadUser();
      } catch {
        // Preserve the token during backend downtime.
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    initializeAuth();

    return () => {
      mounted = false;
    };
  }, [loadUser]);

  // Restore authentication after successful backend health checks.
  useEffect(() => {
    if (!isAvailable || loading || isAuthenticated) {
      return;
    }

    const token = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);

    if (!token) {
      return;
    }

    const timeoutId = setTimeout(() => {
      loadUser().catch(() => {
        // Retry on the next successful backend health check.
      });
    }, 0);

    return () => clearTimeout(timeoutId);
  }, [isAvailable, availabilityRevision, loading, isAuthenticated, loadUser]);

  // Handle unauthorized responses.
  useEffect(() => {
    function handleUnauthorized() {
      logout();
    }

    window.addEventListener('connectly:unauthorized', handleUnauthorized);

    return () => {
      window.removeEventListener('connectly:unauthorized', handleUnauthorized);
    };
  }, [logout]);

  const login = async (credentials) => {
    await authService.login(credentials);
    await loadUser();

    if (!localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN)) {
      throw new Error(ERROR_MESSAGES.AUTHENTICATION_FAILED);
    }
  };

  const register = async (userData) => {
    return authService.register(userData);
  };

  const updateProfile = async (profileData) => {
    const updatedProfile = await authService.updateProfile(profileData);

    setUser((currentUser) => ({
      ...currentUser,
      firstName: updatedProfile.firstName,
      lastName: updatedProfile.lastName,
      bio: updatedProfile.bio,
      profilePictureUrl: updatedProfile.profilePictureUrl,
      dateOfBirth: updatedProfile.dateOfBirth,
    }));

    return updatedProfile;
  };

  const value = {
    user,
    loading,
    isAuthenticated,
    login,
    register,
    logout,
    updateProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export { AuthProvider };
