import { useEffect, useState } from 'react';
import { useNavigate, useOutletContext, useParams } from 'react-router-dom';

import Avatar from '../components/common/Avatar';
import PostCard from '../components/posts/PostCard';

import messageService from '../services/messageService';
import userService from '../services/userService';

import { ROUTES } from '../constants/routeConstants';
import { getInitials } from '../utils/userUtils';

function Profile() {
  const { user, posts, fetchPosts, suggestions = [], users = [] } = useOutletContext();

  const { username } = useParams();
  const navigate = useNavigate();

  const [startingConversation, setStartingConversation] = useState(false);
  const [messageError, setMessageError] = useState('');

  const [publicProfile, setPublicProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState('');

  const isOwnProfile = username === user?.username;

  useEffect(() => {
    document.title = 'Profile | Connectly';
  }, []);

  const selectedUser = isOwnProfile
    ? user
    : users.find((person) => person.username === username) ||
      suggestions.find((person) => person.username === username);

  useEffect(() => {
    if (isOwnProfile || !selectedUser?.id) {
      return;
    }

    let active = true;

    async function fetchPublicProfile() {
      try {
        const response = await userService.getPublicProfile(selectedUser.id);

        if (active) {
          setPublicProfile({
            userId: selectedUser.id,
            data: response,
          });
          setProfileError('');
        }
      } catch (error) {
        console.error('Unable to load public profile:', error);

        if (active) {
          setProfileError('Unable to load profile information.');
        }
      } finally {
        if (active) {
          setProfileLoading(false);
        }
      }
    }

    fetchPublicProfile();

    return () => {
      active = false;
    };
  }, [isOwnProfile, selectedUser?.id]);

  const currentPublicProfile =
    publicProfile && publicProfile.userId === selectedUser?.id ? publicProfile.data : null;

  const profileUser = isOwnProfile
    ? {
        ...user,
        ...(user?.profile || {}),
      }
    : currentPublicProfile
      ? {
          ...selectedUser,
          ...currentPublicProfile,
          ...(currentPublicProfile.profile || {}),
        }
      : selectedUser;

  const dateOfBirth = profileUser?.dateOfBirth
    ? new Date(profileUser.dateOfBirth).toLocaleDateString()
    : null;

  const userPosts = posts.filter((post) => post.authorUsername === username);

  async function handleStartConversation() {
    if (!profileUser?.id || startingConversation) return;

    try {
      setStartingConversation(true);
      setMessageError('');

      const conversation = await messageService.createConversation(profileUser.id);

      navigate(ROUTES.MESSAGES, {
        state: { conversation },
      });
    } catch (error) {
      setMessageError(
        error.response?.data?.message || 'Unable to start conversation. Please try again.',
      );
    } finally {
      setStartingConversation(false);
    }
  }

  if (!profileUser) {
    return (
      <section className="page-section">
        <div className="empty-feed">
          <h3>User not found</h3>
          <p>This profile doesn't exist.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="page-section">
      <div className="welcome-heading">
        <div>
          <span className="welcome-label">{isOwnProfile ? 'YOUR SPACE' : 'COMMUNITY MEMBER'}</span>

          <h1>{isOwnProfile ? 'My Profile' : `${profileUser.firstName}'s Profile`}</h1>
        </div>
      </div>

      <div className="profile-card">
        <div className="sidebar-profile">
          <Avatar
            initials={getInitials(profileUser.firstName, profileUser.lastName)}
            profilePictureUrl={profileUser.profilePictureUrl}
            color="lavender"
            size="large"
          />

          <div className="profile-user-info">
            <strong>
              {profileUser.firstName} {profileUser.lastName}
            </strong>

            <span>@{profileUser.username}</span>
          </div>
        </div>

        <div className="profile-bio-section">
          <h3>About</h3>

          {profileLoading ? (
            <p className="profile-bio">Loading profile information...</p>
          ) : profileError ? (
            <p className="messaging-error">{profileError}</p>
          ) : (
            <p className="profile-bio">{profileUser.bio || 'No bio added yet.'}</p>
          )}

          {!profileLoading && !profileError && dateOfBirth && (
            <p className="profile-age">
              <strong>Date of birth:</strong> {dateOfBirth}
            </p>
          )}
        </div>

        <div className="profile-stats">
          <div>
            <span>Posts: </span>
            <strong>{userPosts.length}</strong>
          </div>
        </div>

        {!isOwnProfile && (
          <button
            type="button"
            className="start-conversation-button"
            onClick={handleStartConversation}
            disabled={startingConversation}
          >
            {startingConversation ? 'Opening conversation...' : '✉ Start a conversation'}
          </button>
        )}

        {messageError && (
          <p className="messaging-error" role="alert">
            {messageError}
          </p>
        )}
      </div>

      <br />

      <div className="posts-list">
        {userPosts.length === 0 ? (
          <div className="empty-feed">
            <h3>No posts yet</h3>
          </div>
        ) : (
          userPosts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              user={user}
              onPostUpdated={fetchPosts}
              onPostDeleted={fetchPosts}
            />
          ))
        )}
      </div>
    </section>
  );
}

export default Profile;
