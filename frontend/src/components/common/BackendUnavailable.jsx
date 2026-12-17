import { useTheme } from '../../hooks/useTheme.js';
import { useBackend } from '../../hooks/useBackend.js';
import './BackendUnavailable.css';

function BackendUnavailable() {
  const { darkMode, setDarkMode } = useTheme();
  const { checkBackend } = useBackend();

  return (
    <div className={`backend-unavailable ${darkMode ? 'dark-theme' : 'light-theme'}`}>
      <button
        type="button"
        className="backend-theme-toggle"
        onClick={() => setDarkMode((current) => !current)}
        aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
        title={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
      >
        {darkMode ? '☀️' : '🌙'}
      </button>

      <div className="backend-unavailable-card">
        <div className="backend-unavailable-icon">
          <span>!</span>
        </div>

        <h1>We'll be back shortly</h1>

        <p>
          Connectly is temporarily unavailable because our servers are currently offline or
          restarting.
        </p>

        <p className="backend-unavailable-secondary">
          Don't worry. We're checking the connection automatically and will restore your session as
          soon as the service is available.
        </p>

        <button type="button" className="backend-retry-button" onClick={checkBackend}>
          Try again
        </button>

        <div className="backend-connection-status">
          <span className="backend-status-dot" />
          Waiting for server connection...
        </div>

        <div className="backend-unavailable-footer">Connectly</div>
      </div>
    </div>
  );
}

export default BackendUnavailable;
