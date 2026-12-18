import { useState } from 'react';
import { Outlet, useNavigate, Link } from 'react-router-dom';

import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../hooks/useTheme';
import { useMessagesContext } from '../../hooks/useMessagesContext';

import Sidebar from './Sidebar';
import RightSidebar from './RightSidebar';
import MobileHeader from './MobileHeader';
import MobileNavigation from './MobileNavigation';

import CreatePostModal from '../modals/CreatePostModal';

import usePosts from '../../hooks/usePosts';
import useSuggestions from '../../hooks/useSuggestions';

import { ROUTES } from '../../constants/routeConstants';
import { CONFIRM_MESSAGES } from '../../constants/messageConstants.js';
import { APP_CONFIG } from '../../constants/appConstants';

function DashboardLayout() {
  const { user, logout } = useAuth();
  const { darkMode, setDarkMode } = useTheme();
  const { unreadCount } = useMessagesContext();

  const navigate = useNavigate();

  const [showCreatePost, setShowCreatePost] = useState(false);

  const { posts, loading, error, fetchPosts } = usePosts();
  const { suggestions } = useSuggestions();

  function handleLogout() {
    if (window.confirm(CONFIRM_MESSAGES.LOGOUT)) {
      logout();
    }
  }

  async function handlePostCreated() {
    await fetchPosts();
    setShowCreatePost(false);
    navigate(ROUTES.HOME);
  }

  return (
    <div className={`app-shell ${darkMode ? 'dark-theme' : 'light-theme'}`}>
      <div className="center-top-bar" />

      <Sidebar
        user={user}
        darkMode={darkMode}
        setDarkMode={setDarkMode}
        onLogout={handleLogout}
        onCreatePost={() => setShowCreatePost(true)}
        unreadCount={unreadCount}
      />

      <main className="main-content">
        <MobileHeader darkMode={darkMode} setDarkMode={setDarkMode} />

        <div className="feed-scroll-area">
          <div className="content-layout">
            <div className="feed-column">
              <Outlet
                context={{
                  user,
                  posts,
                  loading,
                  error,
                  fetchPosts,
                  suggestions,
                  darkMode,
                  setDarkMode,
                  onCreatePost: () => setShowCreatePost(true),
                }}
              />
            </div>
          </div>
        </div>
      </main>

      <RightSidebar user={user} suggestions={suggestions} />

      <footer className="app-frame-footer">
        <span>
          {APP_CONFIG.NAME.toUpperCase()} © {APP_CONFIG.COPYRIGHT_YEAR}
        </span>

        <span>Made with ♡ for meaningful connections</span>

        <nav className="app-frame-footer-links">
          <Link to={ROUTES.ABOUT}>About</Link>
          <Link to={ROUTES.HELP}>Help</Link>
          <Link to={ROUTES.PRIVACY}>Privacy</Link>
          <Link to={ROUTES.TERMS}>Terms</Link>
        </nav>
      </footer>

      <MobileNavigation onCreatePost={() => setShowCreatePost(true)} />

      {showCreatePost && (
        <CreatePostModal
          onClose={() => setShowCreatePost(false)}
          onPostCreated={handlePostCreated}
        />
      )}
    </div>
  );
}

export default DashboardLayout;
