import { useNavigate, useLocation } from 'react-router-dom';

import Avatar from '../common/Avatar';
import { ROUTES, getProfileRoute } from '../../constants/routeConstants';

function Sidebar({ user, darkMode, setDarkMode, onCreatePost, onLogout, unreadCount = 0 }) {
  const navigate = useNavigate();
  const location = useLocation();

  const navigation = [
    { label: 'Home', icon: '⌂', path: ROUTES.HOME },
    { label: 'Explore', icon: '⌕', path: ROUTES.EXPLORE },
    {
      label: 'Notifications',
      icon: '♡',
      path: ROUTES.NOTIFICATIONS,
    },
    {
      label: 'Messages',
      icon: '✉',
      path: ROUTES.MESSAGES,
      unreadCount,
    },
    {
      label: 'Profile',
      icon: '◉',
      path: getProfileRoute(user?.username || ''),
    },
    { label: 'Settings', icon: '⚙', path: ROUTES.SETTINGS },
  ];

  async function handleLogout() {
    const confirmed = window.confirm('Are you sure you want to log out?');

    if (!confirmed) return;

    try {
      await onLogout();
    } catch (error) {
      console.error('Logout failed:', error);
    } finally {
      navigate(ROUTES.LOGIN, { replace: true });
    }
  }

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-symbol">c.</div>
        <span>connectly</span>
      </div>

      <div
        className="sidebar-profile"
        onClick={() => navigate(getProfileRoute(user?.username || ''))}
        style={{ cursor: 'pointer' }}
      >
        <Avatar
          initials={`${user?.firstName?.[0] || ''}${user?.lastName?.[0] || ''}`.toUpperCase()}
          profilePictureUrl={user?.profilePictureUrl}
          color="lavender"
          size="large"
        />

        <div>
          <strong>
            {user?.firstName} {user?.lastName}
          </strong>

          <span>@{user?.username}</span>
        </div>
      </div>

      <nav className="navigation">
        <p className="nav-heading">MENU</p>

        {navigation.map((item) => {
          const isActive =
            location.pathname === item.path ||
            (item.label === 'Profile' && location.pathname.startsWith(ROUTES.PROFILE));

          const hasUnread = item.label === 'Messages' && item.unreadCount > 0;

          return (
            <button
              key={item.label}
              className={`nav-item ${isActive ? 'active' : ''} ${hasUnread ? 'has-unread' : ''}`}
              onClick={() => navigate(item.path)}
            >
              <span className="nav-icon">{item.icon}</span>
              <span>{item.label}</span>

              {hasUnread && (
                <span className="unread-badge">
                  {item.unreadCount > 9 ? '9+' : item.unreadCount}
                </span>
              )}
            </button>
          );
        })}

        <button className="nav-item" onClick={onCreatePost}>
          <span className="nav-icon">+</span>
          <span>Create post</span>
        </button>
      </nav>

      <div className="sidebar-bottom">
        <button className="nav-item theme-button" onClick={() => setDarkMode(!darkMode)}>
          <span className="nav-icon">{darkMode ? '☀' : '☾'}</span>

          <span>{darkMode ? 'Light mode' : 'Dark mode'}</span>
        </button>

        <button type="button" className="nav-item logout-button" onClick={handleLogout}>
          <span className="nav-icon">↪</span>
          <span>Log out</span>
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;
