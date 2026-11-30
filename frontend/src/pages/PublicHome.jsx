import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTheme } from '../hooks/useTheme';

import postService from '../services/postService';

import UnauthenticatedPostCard from '../components/posts/UnauthenticatedPostCard';
import LoginRequiredModal from '../components/modals/LoginRequiredModal';

import './PublicHome.css';

import { ROUTES } from '../constants/routeConstants';

function PublicHome() {
    const navigate = useNavigate();
    const { darkMode, setDarkMode } = useTheme();

    const [posts, setPosts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [showLoginModal, setShowLoginModal] = useState(false);
    const [loginAction, setLoginAction] = useState('');

    // Fetch posts for retry functionality
    async function fetchPosts() {
        try {
            setLoading(true);
            setError('');

            const response = await postService.getAllPosts();

            const postData = Array.isArray(response)
                ? response
                : response?.posts ||
                response?.data?.posts ||
                response?.data ||
                [];

            setPosts(Array.isArray(postData) ? postData : []);
        } catch (err) {
            console.error('Unable to load posts:', err);
            setError('Unable to load posts. Please try again.');
        } finally {
            setLoading(false);
        }
    }

    // Initial posts loading
    useEffect(() => {
        let isMounted = true;

        async function loadInitialPosts() {
            try {
                const response = await postService.getAllPosts();

                const postData = Array.isArray(response)
                    ? response
                    : response?.posts ||
                    response?.data?.posts ||
                    response?.data ||
                    [];

                if (isMounted) {
                    setPosts(Array.isArray(postData) ? postData : []);
                }
            } catch (err) {
                console.error('Unable to load posts:', err);

                if (isMounted) {
                    setError('Unable to load posts. Please try again.');
                }
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        }

        loadInitialPosts();

        return () => {
            isMounted = false;
        };
    }, []);

    function requireLogin(action) {
        setLoginAction(action);
        setShowLoginModal(true);
    }

    function closeLoginModal() {
        setShowLoginModal(false);
        setLoginAction('');
    }

    function goToLogin() {
        closeLoginModal();
        navigate(ROUTES.LOGIN);
    }

    function goToRegister() {
        closeLoginModal();
        navigate(ROUTES.REGISTER);
    }

    return (
        <div className={`app-shell ${darkMode ? 'dark-theme' : ''}`}>

            {/* LEFT SIDEBAR */}
            <aside className="sidebar">

                <Link to="/" className="brand">
                    <div className="brand-symbol">C</div>
                    <span>Connectly</span>
                </Link>

                <div className="public-sidebar-intro">
                    <h3>Welcome to Connectly!</h3>
                    <p>
                        Your space to connect, discover and
                        share meaningful moments.
                    </p>
                </div>

                <p className="nav-heading">DISCOVER</p>

                <nav className="navigation">
                    <a href="#feed" className="nav-item active">
                        <span className="nav-icon">⌂</span>
                        <span>Explore posts</span>
                    </a>

                    <a href="#about" className="nav-item">
                        <span className="nav-icon">♡</span>
                        <span>About us</span>
                    </a>
                </nav>

                <div className="public-sidebar-bottom">

                    <button
                        className="nav-item theme-button"
                        onClick={() => setDarkMode(!darkMode)}
                    >
                    <span className="nav-icon">
                        {darkMode ? '☀' : '☾'}
                    </span>

                        <span>
                        {darkMode ? 'Light mode' : 'Dark mode'}
                    </span>
                    </button>

                    <button
                        className="create-button public-sidebar-button"
                        onClick={goToRegister}
                    >
                        Join Connectly
                    </button>

                    <button
                        className="public-login-button"
                        onClick={() => navigate(ROUTES.LOGIN)}
                    >
                        Already a member? Log in
                    </button>

                </div>

                <div className="sidebar-footer">
                    <span>© {new Date().getFullYear()} Connectly</span>
                    <span>Made for meaningful connections.</span>
                </div>

            </aside>

            {/* MAIN CONTENT */}
            <main className="main-content">

                {/* MOBILE HEADER */}
                <header className="mobile-header">
                    <Link to="/" className="brand">
                        <div className="brand-symbol">C</div>
                        <span>Connectly</span>
                    </Link>

                    <button
                        className="public-mobile-login"
                        onClick={() => navigate(ROUTES.LOGIN)}
                    >
                        Log in
                    </button>
                </header>

                <div className="content-layout">

                    {/* FEED COLUMN */}
                    <section className="feed-column">

                        {/* WELCOME */}
                        <div className="welcome-heading public-welcome">

                            <div>
                                <span className="welcome-label">
                                    YOUR COMMUNITY, YOUR SPACE
                                </span>

                                <h1>
                                    Discover. Connect.
                                    <span> Share.</span>
                                </h1>

                                <p>
                                    Explore what people are sharing
                                    with the Connectly community.
                                </p>
                            </div>

                            <button
                                className="create-button"
                                onClick={() => requireLogin('create a post')}
                            >
                                + Create post
                            </button>

                        </div>

                        {/* FEED HEADING */}
                        <div className="feed-heading" id="feed">
                            <h2>Community Feed</h2>
                            <span className="welcome-label">
                                PUBLIC POSTS
                            </span>
                        </div>

                        {/* LOADING */}
                        {loading && (
                            <div className="public-loading">
                                <div className="loading-spinner" />
                                <p>Loading community posts...</p>
                            </div>
                        )}

                        {/* ERROR */}
                        {!loading && error && (
                            <div className="public-error">
                                <p>{error}</p>

                                <button
                                    className="create-button"
                                    onClick={fetchPosts}
                                >
                                    Try again
                                </button>
                            </div>
                        )}

                        {/* EMPTY FEED */}
                        {!loading && !error && posts.length === 0 && (
                            <div className="public-empty">
                                <div>🌸</div>

                                <h3>Nothing here just yet!</h3>

                                <p>
                                    Join Connectly and be among
                                    the first to share something.
                                </p>

                                <button
                                    className="create-button"
                                    onClick={goToRegister}
                                >
                                    Join the community
                                </button>
                            </div>
                        )}

                        {/* POSTS */}
                        {!loading && !error && posts.length > 0 && (
                            <div className="posts-list">

                                {posts.map(post => (
                                    <UnauthenticatedPostCard
                                        key={post.id}
                                        post={post}
                                    />
                                ))}

                            </div>
                        )}

                        {/* JOIN CTA */}
                        <div className="public-feed-cta">
                            <h2>There's more to Connectly!</h2>

                            <p>
                                Create an account to like posts,
                                leave comments and share your
                                own moments with the community.
                            </p>

                            <button
                                className="create-button"
                                onClick={goToRegister}
                            >
                                Create your free account
                            </button>
                        </div>

                    </section>

                    {/* RIGHT SIDEBAR */}
                    <aside className="right-sidebar">

                        <div className="public-join-card">

                            <div className="public-join-icon">
                                💜
                            </div>

                            <h3>Be part of something beautiful.</h3>

                            <p>
                                Connect with people, discover
                                new perspectives and share
                                your everyday moments.
                            </p>

                            <button
                                className="create-button"
                                onClick={goToRegister}
                            >
                                Sign up for free
                            </button>

                        </div>

                        <div className="public-features" id="about">

                            <h3>What you can do on Connectly</h3>

                            <div className="public-feature-item">
                                <span className="public-feature-icon">♡</span>
                                <div className="public-feature-text">
                                    <strong>Share moments</strong>
                                    <p>
                                        Express yourself through posts and photos.
                                    </p>
                                </div>
                            </div>

                            <div className="public-feature-item">
                                <span className="public-feature-icon">🌍</span>
                                <div className="public-feature-text">
                                    <strong>Discover people</strong>
                                    <p>
                                        Explore different perspectives and interests.
                                    </p>
                                </div>
                            </div>

                            <div className="public-feature-item">
                                <span className="public-feature-icon">💬</span>
                                <div className="public-feature-text">
                                    <strong>Build connections</strong>
                                    <p>
                                        Connect through conversations and shared experiences.
                                    </p>
                                </div>
                            </div>

                        </div>

                        <div className="right-footer">
                            <Link to="/about">About</Link>
                            {' · '}
                            <Link to="/privacy">Privacy</Link>
                            {' · '}
                            <Link to="/terms">Terms</Link>
                            {' · '}
                            <Link to="/help">Help</Link>
                        </div>

                    </aside>

                </div>

            </main>

            {/* LOGIN MODAL */}
            {showLoginModal && (
                <LoginRequiredModal
                    isOpen={showLoginModal}
                    action={loginAction}
                    onClose={closeLoginModal}
                    onLogin={goToLogin}
                    onRegister={goToRegister}
                />
            )}

        </div>
    );
}

export default PublicHome;
