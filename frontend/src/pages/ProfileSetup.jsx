import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../hooks/useTheme';

import userService from '../services/userService';

import { ROUTES } from '../constants/routeConstants';

import './Auth.css';
import './ProfileSetup.css';

const MAX_BIO_LENGTH = 500;
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

function ProfileSetup() {
  const navigate = useNavigate();

  const { user, updateProfile } = useAuth();
  const { darkMode, setDarkMode } = useTheme();

  const [profile, setProfile] = useState({
    firstName: '',
    lastName: '',
    bio: '',
    dateOfBirth: null,
  });

  const [profilePicture, setProfilePicture] = useState(null);
  const [preview, setPreview] = useState('');

  const previewUrlRef = useRef(null);

  const [loading, setLoading] = useState(false);
  const [profileLoading, setProfileLoading] = useState(true);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    document.title = 'Complete Your Profile | Connectly';

    let mounted = true;

    async function loadProfile() {
      try {
        const data = await userService.getMyProfile();

        if (!mounted) return;

        setProfile({
          firstName: data.firstName || user?.firstName || '',
          lastName: data.lastName || user?.lastName || '',
          bio: data.bio || '',
          dateOfBirth: data.dateOfBirth || null,
        });
      } catch (err) {
        if (!mounted) return;

        setError(err.response?.data?.message || 'Unable to load your profile. Please try again.');
      } finally {
        if (mounted) {
          setProfileLoading(false);
        }
      }
    }

    loadProfile();

    return () => {
      mounted = false;
    };
  }, [user?.firstName, user?.lastName]);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = null;
      }
    };
  }, []);

  function handlePictureChange(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    setError('');
    setSuccess('');

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError('Please select a JPG, PNG or WebP image.');
      event.target.value = '';
      return;
    }

    if (file.size > MAX_IMAGE_SIZE || file.size === 0) {
      setError('Image size must not exceed 5 MB.');
      event.target.value = '';
      return;
    }

    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
    }

    const objectUrl = URL.createObjectURL(file);

    previewUrlRef.current = objectUrl;

    setProfilePicture(file);
    setPreview(objectUrl);

    event.target.value = '';
  }

  function handleRemovePicture() {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }

    setProfilePicture(null);
    setPreview('');
  }

  function handleBioChange(event) {
    setProfile((current) => ({
      ...current,
      bio: event.target.value,
    }));

    setError('');
    setSuccess('');
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setError('');
    setSuccess('');

    if (profileLoading) {
      setError('Please wait while your profile loads.');
      return;
    }

    if (!profile.firstName.trim() || !profile.lastName.trim()) {
      setError('Your profile information is incomplete. Please try again.');
      return;
    }

    try {
      setLoading(true);

      if (profile.bio.trim()) {
        await updateProfile({
          firstName: profile.firstName,
          lastName: profile.lastName,
          bio: profile.bio.trim(),
          dateOfBirth: profile.dateOfBirth,
        });
      }

      if (profilePicture) {
        await userService.uploadProfilePicture(profilePicture);
      }

      setSuccess('Your profile is ready! Welcome to Connectly.');

      navigate(ROUTES.HOME, { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          'Unable to save your profile. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  }

  function handleSkip() {
    navigate(ROUTES.HOME, { replace: true });
  }

  return (
    <div className={`auth-page profile-setup-page ${darkMode ? 'dark-theme' : 'light-theme'}`}>
      <div className="auth-decoration decoration-one" />
      <div className="auth-decoration decoration-two" />

      <button
        type="button"
        className="auth-theme-toggle"
        onClick={() => setDarkMode((current) => !current)}
        aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
        title={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
      >
        {darkMode ? '☀️' : '🌙'}
      </button>

      <div className="auth-container">
        <div className="auth-brand">
          <div className="brand-symbol">c.</div>
          <span>connectly</span>
        </div>

        <div className="auth-card profile-setup-card">
          <div className="profile-setup-progress">
            <span>STEP 2 OF 2</span>

            <div className="progress-track">
              <div className="progress-fill" />
            </div>
          </div>

          <div className="auth-heading">
            <div className="auth-icon">✦</div>

            <h1>Make yourself at home!</h1>

            <p>
              Let's personalize your profile. Add a picture and tell the community a little about
              yourself.
            </p>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="profile-picture-section">
              <div className="profile-picture-preview">
                {preview ? (
                  <img src={preview} alt="Profile preview" />
                ) : (
                  <span className="profile-picture-placeholder">
                    {profile.firstName?.charAt(0)?.toUpperCase() || '👤'}
                  </span>
                )}
              </div>

              <label htmlFor="profilePicture" className="profile-picture-upload">
                <span>📷</span>
                Choose profile picture
              </label>

              <input
                id="profilePicture"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handlePictureChange}
                hidden
                disabled={loading}
              />

              <p className="profile-picture-hint">JPG, PNG or WebP · Maximum 5 MB</p>

              {profilePicture && (
                <button
                  type="button"
                  className="remove-picture-button"
                  onClick={handleRemovePicture}
                  disabled={loading}
                >
                  Remove picture
                </button>
              )}
            </div>

            <div className="form-group profile-bio-group">
              <label htmlFor="profileBio">
                About you
                <span className="optional-label">Optional</span>
              </label>

              <textarea
                id="profileBio"
                name="bio"
                placeholder="Tell people a little about yourself..."
                value={profile.bio}
                onChange={handleBioChange}
                maxLength={MAX_BIO_LENGTH}
                rows={4}
                disabled={loading || profileLoading}
              />

              <div className="bio-character-count">
                {profile.bio.length}/{MAX_BIO_LENGTH} characters
              </div>
            </div>

            {error && (
              <div className="auth-error" role="alert">
                {error}
              </div>
            )}

            {success && (
              <div className="auth-success" role="status">
                {success}
              </div>
            )}

            <button type="submit" className="auth-submit" disabled={loading || profileLoading}>
              {loading ? 'Saving your profile...' : 'Save and continue'}
            </button>
          </form>

          <button
            type="button"
            className="profile-skip-button"
            onClick={handleSkip}
            disabled={loading}
          >
            Skip for now
            <span> →</span>
          </button>

          <p className="profile-setup-note">
            You can always personalize your profile later in settings.
          </p>
        </div>

        <p className="auth-footer">Made with ♡ for meaningful connections.</p>
      </div>
    </div>
  );
}

export default ProfileSetup;
