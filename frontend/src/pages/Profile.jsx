import { useEffect, useState } from 'react';
import { useNavigate, useOutletContext, useParams } from 'react-router-dom';

import Avatar from '../components/common/Avatar';
import PostCard from '../components/posts/PostCard';

import messageService from '../services/messageService';
import { ROUTES } from '../constants/routeConstants';
import { getInitials } from '../utils/userUtils';

function Profile() {
  const { user, posts, fetchPosts, suggestions = [], users = [] } = useOutletContext();

  const { username } = useParams();
  const navigate = useNavigate();

  const [startingConversation, setStartingConversation] = useState(false);
  const [messageError, setMessageError] = useState('');

  const isOwnProfile = username === user?.username;

  useEffect(() => {
    document.title = 'Profile | Connectly';
  }, []);

  const profileUser = isOwnProfile
    ? user
    : users.find((person) => person.username === username) ||
      suggestions.find((person) => person.username === username);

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
            color="lavender"
            size="large"
          />

          <div>
            <strong>
              {profileUser.firstName} {profileUser.lastName}
            </strong>

            <span>@{profileUser.username}</span>
          </div>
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
