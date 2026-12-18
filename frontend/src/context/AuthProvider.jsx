import { useCallback, useEffect, useRef, useState } from 'react';

import { AuthContext } from './AuthContext';
import { useBackend } from '../hooks/useBackend';
import authService from '../services/authService';

import { STORAGE_KEYS } from '../constants/storageConstants';
import { ERROR_MESSAGES } from '../constants/messageConstants.js';

import { normalizeUser } from '../utils/userNormalizer';

import { invalidateAuthSession } from '../services/api';

function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const loadUserRequest = useRef(null);
  const authVersion = useRef(0);
  const explicitLogout = useRef(false);

  const { isAvailable, availabilityRevision } = useBackend();

  const clearAuthenticationState = useCallback(() => {
    invalidateAuthSession();
    authVersion.current += 1;

    authService.clearLocalAuthentication();

    setUser(null);
    setIsAuthenticated(false);
  }, []);

  const logout = useCallback(async () => {
    explicitLogout.current = true;

    invalidateAuthSession();
    authVersion.current += 1;

    setUser(null);
    setIsAuthenticated(false);

    authService.clearLocalAuthentication();

    try {
      await authService.logout();
    } catch (error) {
      console.error('Unable to complete server-side logout:', error);
    }
  }, []);

  const loadUser = useCallback(async () => {
    if (explicitLogout.current) {
      return null;
    }

    const currentVersion = authVersion.current;

    if (loadUserRequest.current?.version === currentVersion) {
      return loadUserRequest.current.promise;
    }

    const request = (async () => {
      try {
        let token = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);

        if (!token) {
          try {
            await authService.refresh();
          } catch (error) {
            if (authVersion.current === currentVersion) {
              setUser(null);
              setIsAuthenticated(false);
            }

            if (!error.response) {
              throw error;
            }

            return null;
          }

          if (explicitLogout.current || authVersion.current !== currentVersion) {
            return null;
          }

          token = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
        }

        if (!token) {
          return null;
        }

        let currentUser;

        try {
          currentUser = await authService.getCurrentUser();
        } catch (error) {
          if (error.response?.status !== 401) {
            throw error;
          }

          if (explicitLogout.current || authVersion.current !== currentVersion) {
            return null;
          }

          await authService.refresh();

          if (explicitLogout.current || authVersion.current !== currentVersion) {
            return null;
          }

          currentUser = await authService.getCurrentUser();
        }

        if (
          explicitLogout.current ||
          authVersion.current !== currentVersion ||
          !localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN)
        ) {
          return null;
        }

        const normalizedUser = normalizeUser(currentUser);

        setUser(normalizedUser);
        setIsAuthenticated(true);

        return normalizedUser;
      } catch (error) {
        console.error('Unable to restore authenticated user:', error);

        if (
          !explicitLogout.current &&
          authVersion.current === currentVersion &&
          error.response?.status === 401
        ) {
          clearAuthenticationState();
        }

        throw error;
      }
    })();

    const requestEntry = {
      version: currentVersion,
      promise: request,
    };

    loadUserRequest.current = requestEntry;

    try {
      return await request;
    } finally {
      if (loadUserRequest.current === requestEntry) {
        loadUserRequest.current = null;
      }
    }
  }, [clearAuthenticationState]);

  const refreshUser = useCallback(async () => {
    const currentVersion = authVersion.current;

    if (explicitLogout.current) {
      return null;
    }

    const updatedUser = await authService.getCurrentUser();

    if (
      explicitLogout.current ||
      authVersion.current !== currentVersion ||
      !localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN)
    ) {
      return null;
    }

    const normalizedUser = normalizeUser(updatedUser);

    setUser(normalizedUser);
    setIsAuthenticated(true);

    return normalizedUser;
  }, []);

  // Initial authentication restoration.
  useEffect(() => {
    let mounted = true;

    async function initializeAuth() {
      try {
        await loadUser();
      } catch {
        // Preserve local authentication during temporary backend failures.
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

  // Restore authentication when the backend becomes available.
  useEffect(() => {
    if (explicitLogout.current || !isAvailable || loading || isAuthenticated) {
      return;
    }

    const timeoutId = setTimeout(() => {
      loadUser().catch(() => {});
    }, 0);

    return () => clearTimeout(timeoutId);
  }, [isAvailable, availabilityRevision, loading, isAuthenticated, loadUser]);

  // Handle unauthorized responses.
  useEffect(() => {
    function handleUnauthorized() {
      clearAuthenticationState();
    }

    window.addEventListener('connectly:unauthorized', handleUnauthorized);

    return () => {
      window.removeEventListener('connectly:unauthorized', handleUnauthorized);
    };
  }, [clearAuthenticationState]);

  const login = async (credentials) => {
    explicitLogout.current = false;

    invalidateAuthSession();
    authVersion.current += 1;

    await authService.login(credentials);

    await loadUser();

    if (!localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN)) {
      throw new Error(ERROR_MESSAGES.AUTHENTICATION_FAILED);
    }
  };

  const register = async (userData) => {
    const response = await authService.register(userData);

    await login({
      email: userData.email,
      password: userData.password,
    });

    return response;
  };

  const updateProfile = async (profileData) => {
    const updatedProfile = await authService.updateProfile(profileData);

    setUser((currentUser) => {
      if (!currentUser) {
        return currentUser;
      }

      return normalizeUser({
        ...currentUser,
        ...updatedProfile,
      });
    });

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
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export { AuthProvider };
