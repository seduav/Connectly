import { useEffect, useRef, useState } from 'react';

import { useAuth } from '../hooks/useAuth';
import { useOutletContext } from 'react-router-dom';

import userService from '../services/userService';

import { API_CONFIG } from '../constants/apiConstants';

import { THEMES } from '../constants/appConstants';

import { VALIDATION } from '../constants/validationConstants';

import { ERROR_MESSAGES } from '../constants/messageConstants.js';

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

function createInitialFormData(user) {
  return {
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    bio: user?.profile?.bio || user?.bio || '',
    dateOfBirth: user?.profile?.dateOfBirth || user?.dateOfBirth || '',
  };
}

function ProfileSettingsForm({ user, updateProfile, refreshUser }) {
  const [formData, setFormData] = useState(() => createInitialFormData(user));

  const [saving, setSaving] = useState(false);
  const [pictureLoading, setPictureLoading] = useState(false);

  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const [profilePicture, setProfilePicture] = useState(null);
  const [preview, setPreview] = useState('');

  const [pictureVersion, setPictureVersion] = useState(0);

  const previewUrlRef = useRef(null);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = null;
      }
    };
  }, []);

  function clearPreview() {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }

    setPreview('');
  }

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

    clearPreview();

    const objectUrl = URL.createObjectURL(file);

    previewUrlRef.current = objectUrl;

    setProfilePicture(file);
    setPreview(objectUrl);

    event.target.value = '';
  }

  function handleCancelPicture() {
    clearPreview();
    setProfilePicture(null);
  }

  async function handleDeletePicture() {
    if (pictureLoading || saving) return;

    try {
      setPictureLoading(true);
      setError('');
      setSuccess('');

      await userService.deleteProfilePicture();

      clearPreview();
      setProfilePicture(null);

      await refreshUser();

      setPictureVersion((previous) => previous + 1);

      setSuccess('Profile picture removed successfully.');

      window.dispatchEvent(new Event('connectly:profile-picture-updated'));
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to remove your profile picture.');
    } finally {
      setPictureLoading(false);
    }
  }

  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError('');
    setSuccess('');
  }

  async function handleSaveProfile(event) {
    event.preventDefault();

    if (saving || pictureLoading) return;

    setError('');
    setSuccess('');

    if (!formData.firstName.trim()) {
      setError(ERROR_MESSAGES.FIRST_NAME_REQUIRED);
      return;
    }

    if (!formData.lastName.trim()) {
      setError(ERROR_MESSAGES.LAST_NAME_REQUIRED);
      return;
    }

    try {
      setSaving(true);

      // Step 1: Save profile information.
      await updateProfile({
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        bio: formData.bio,
        dateOfBirth: formData.dateOfBirth || null,
      });

      // Step 2: Upload profile picture if selected.
      if (profilePicture) {
        await userService.uploadProfilePicture(profilePicture);

        clearPreview();
        setProfilePicture(null);

        // Refresh authenticated user information.
        await refreshUser();

        // Refresh the profile picture URL.
        setPictureVersion((previous) => previous + 1);

        window.dispatchEvent(new Event('connectly:profile-picture-updated'));
      }

      setSuccess('Profile updated successfully.');
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Unable to update your profile.');
    } finally {
      setSaving(false);
    }
  }

  const hasProfilePicture =
    Boolean(user?.profilePictureAvailable) || Boolean(user?.profile?.profilePictureAvailable);

  const profilePictureUrl = user?.id
    ? `${API_CONFIG.BASE_URL}/users/${user.id}/profile/picture?v=${pictureVersion}`
    : '';

  return (
    <section className="stories-section">
      <div className="section-heading">
        <div>
          <h2>Profile information</h2>
          <p>Update your personal information.</p>
        </div>
      </div>

      <form onSubmit={handleSaveProfile}>
        <div className="post-edit-form">
          <label htmlFor="firstName">First name</label>

          <input
            id="firstName"
            className="comment-edit-input"
            type="text"
            name="firstName"
            value={formData.firstName}
            onChange={handleChange}
            maxLength={VALIDATION.NAME.MAX_LENGTH}
            required
            disabled={saving}
          />

          <label htmlFor="lastName">Last name</label>

          <input
            id="lastName"
            className="comment-edit-input"
            type="text"
            name="lastName"
            value={formData.lastName}
            onChange={handleChange}
            maxLength={VALIDATION.NAME.MAX_LENGTH}
            required
            disabled={saving}
          />

          <label htmlFor="bio">Bio</label>

          <textarea
            id="bio"
            className="create-post-textarea"
            name="bio"
            value={formData.bio}
            onChange={handleChange}
            maxLength={VALIDATION.BIO.MAX_LENGTH}
            placeholder="Tell people about yourself..."
            disabled={saving}
          />

          <span className="character-counter">
            {formData.bio.length}/{VALIDATION.BIO.MAX_LENGTH} characters
          </span>

          <div className="profile-picture-section">
            <div className="profile-picture-preview">
              {preview ? (
                <img src={preview} alt="Profile preview" />
              ) : hasProfilePicture ? (
                <img src={profilePictureUrl} alt="Profile" key={pictureVersion} />
              ) : (
                <span className="profile-picture-placeholder">
                  {formData.firstName?.charAt(0)?.toUpperCase() || '👤'}
                </span>
              )}
            </div>

            <label htmlFor="profilePicture" className="profile-picture-upload">
              📷 Choose profile picture
            </label>

            <input
              id="profilePicture"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handlePictureChange}
              hidden
              disabled={pictureLoading || saving}
            />

            <p className="profile-picture-hint">JPG, PNG or WebP · Maximum 5 MB</p>

            {profilePicture && (
              <button
                type="button"
                className="remove-picture-button"
                onClick={handleCancelPicture}
                disabled={saving || pictureLoading}
              >
                Cancel selected picture
              </button>
            )}

            {!profilePicture && hasProfilePicture && (
              <button
                type="button"
                className="remove-picture-button"
                onClick={handleDeletePicture}
                disabled={pictureLoading || saving}
              >
                {pictureLoading ? 'Removing...' : 'Remove profile picture'}
              </button>
            )}
          </div>

          <label htmlFor="dateOfBirth">Date of birth</label>

          <input
            id="dateOfBirth"
            className="comment-edit-input"
            type="date"
            name="dateOfBirth"
            value={formData.dateOfBirth || ''}
            onChange={handleChange}
            max={new Date().toISOString().split('T')[0]}
            disabled={saving}
          />
        </div>

        {error && (
          <p className="interaction-error" role="alert">
            {error}
          </p>
        )}

        {success && (
          <p className="comments-status" role="status">
            ✓ {success}
          </p>
        )}

        <button type="submit" className="modal-submit" disabled={saving || pictureLoading}>
          {saving ? 'Saving changes...' : 'Save profile changes'}
        </button>
      </form>
    </section>
  );
}

function Settings() {
  const { user, updateProfile, refreshUser } = useAuth();

  const { darkMode, setDarkMode } = useOutletContext();

  useEffect(() => {
    document.title = 'Settings | Connectly';
  }, []);

  return (
    <div>
      <div className="welcome-heading">
        <div>
          <span className="welcome-label">PERSONALIZATION</span>

          <h1>Settings</h1>

          <p>Manage your account and customize your Connectly experience.</p>
        </div>
      </div>

      <div className="posts-list">
        <ProfileSettingsForm
          key={user?.id || user?.username || 'profile'}
          user={user}
          updateProfile={updateProfile}
          refreshUser={refreshUser}
        />

        <section className="stories-section">
          <div className="section-heading">
            <div>
              <h2>Account information</h2>
              <p>View your Connectly account details.</p>
            </div>
          </div>

          <div className="post-edit-form">
            <label>Username</label>

            <input
              className="comment-edit-input"
              type="text"
              value={user?.username || ''}
              readOnly
            />

            <label>Email address</label>

            <input className="comment-edit-input" type="email" value={user?.email || ''} readOnly />

            <label>Member since</label>

            <input
              className="comment-edit-input"
              type="text"
              value={
                user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'Not available'
              }
              readOnly
            />
          </div>
        </section>

        <section className="stories-section">
          <div className="section-heading">
            <div>
              <h2>Appearance</h2>
              <p>Customize your Connectly experience.</p>
            </div>
          </div>

          <div className="suggestions-list">
            <div className="suggestion">
              <div className="suggestion-info">
                <strong>Dark mode</strong>
                <span>Change between light and dark themes.</span>
              </div>

              <button
                type="button"
                className="filter-button"
                onClick={() => setDarkMode((current) => !current)}
              >
                {darkMode ? 'Light mode' : 'Dark mode'}
              </button>
            </div>

            <div className="suggestion">
              <div className="suggestion-info">
                <strong>Current theme</strong>
                <span>{darkMode ? THEMES.DARK : THEMES.LIGHT}</span>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

export default Settings;
