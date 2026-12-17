import { Navigate, Route, Routes } from 'react-router-dom';

import { useAuth } from './hooks/useAuth';
import { ThemeProvider } from './context/ThemeProvider';
import { MessagesProvider } from './context/MessagesContext';
import { useBackend } from './hooks/useBackend';

import ProtectedRoute from './routes/ProtectedRoute';

import Login from './pages/Login';
import Register from './pages/Register';
import ProfileSetup from './pages/ProfileSetup';

import PublicHome from './pages/PublicHome';
import Dashboard from './pages/Dashboard';
import Explore from './pages/Explore';
import Notifications from './pages/Notifications';
import Messages from './pages/Messages';
import Profile from './pages/Profile';
import Settings from './pages/Settings';
import Info from './pages/Info';

import BackendUnavailable from './components/common/BackendUnavailable.jsx';
import DashboardLayout from './components/layout/DashboardLayout';

import { ROUTES } from './constants/routeConstants';

import './App.css';

function App() {
  const { status, isAvailable } = useBackend();
  const { isAuthenticated, loading } = useAuth();

  if (status === 'checking') {
    return (
      <div className="route-loading">
        <div className="loading-spinner" />
        Connecting to Connectly...
      </div>
    );
  }

  if (!isAvailable) {
    return <BackendUnavailable />;
  }

  if (loading) {
    return (
      <div className="route-loading">
        <div className="loading-spinner" />
        Loading Connectly...
      </div>
    );
  }

  return (
    <ThemeProvider>
      <Routes>
        {/* Public homepage */}
        <Route
          path={ROUTES.PUBLIC_HOME}
          element={isAuthenticated ? <Navigate to={ROUTES.HOME} replace /> : <PublicHome />}
        />

        {/* Authentication */}
        <Route
          path={ROUTES.LOGIN}
          element={isAuthenticated ? <Navigate to={ROUTES.HOME} replace /> : <Login />}
        />

        {/* Registration manages its own authenticated redirect */}
        <Route path={ROUTES.REGISTER} element={<Register />} />

        {/* Protected application */}
        <Route element={<ProtectedRoute />}>
          {/* Profile onboarding without dashboard layout */}
          <Route path={ROUTES.PROFILE_SETUP} element={<ProfileSetup />} />

          {/* Main application */}
          <Route
            path={ROUTES.HOME}
            element={
              <MessagesProvider>
                <DashboardLayout />
              </MessagesProvider>
            }
          >
            <Route index element={<Dashboard />} />

            <Route path="explore" element={<Explore />} />

            <Route path="notifications" element={<Notifications />} />

            <Route path="messages" element={<Messages />} />

            <Route path="profile" element={<Profile />} />

            <Route path="profile/:username" element={<Profile />} />

            <Route path="settings" element={<Settings />} />

            <Route path="about" element={<Info />} />

            <Route path="help" element={<Info />} />

            <Route path="privacy" element={<Info />} />

            <Route path="terms" element={<Info />} />
          </Route>
        </Route>

        {/* Unknown routes */}
        <Route path="*" element={<Navigate to={ROUTES.PUBLIC_HOME} replace />} />
      </Routes>
    </ThemeProvider>
  );
}

export default App;
