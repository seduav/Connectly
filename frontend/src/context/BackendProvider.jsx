import { createContext, useCallback, useEffect, useRef, useState } from 'react';

const BackendContext = createContext(null);

const HEALTH_CHECK_URL =
  import.meta.env.VITE_HEALTH_CHECK_URL || 'http://localhost:8080/actuator/health';

const RETRY_INTERVAL = 5000;

export function BackendProvider({ children }) {
  const [status, setStatus] = useState('checking');
  const [availabilityRevision, setAvailabilityRevision] = useState(0);

  const requestRef = useRef(null);

  const checkBackend = useCallback(async () => {
    // Prevent simultaneous health checks.
    if (requestRef.current) {
      return requestRef.current;
    }

    const request = (async () => {
      try {
        const response = await fetch(HEALTH_CHECK_URL, {
          method: 'GET',
          cache: 'no-store',
        });

        if (!response.ok) {
          setStatus('unavailable');
          return false;
        }

        setStatus('available');

        // Notify consumers that another successful check occurred.
        setAvailabilityRevision((current) => current + 1);

        return true;
      } catch {
        setStatus('unavailable');
        return false;
      }
    })();

    requestRef.current = request;

    try {
      return await request;
    } finally {
      if (requestRef.current === request) {
        requestRef.current = null;
      }
    }
  }, []);

  // Automatic backend monitoring.
  useEffect(() => {
    let cancelled = false;
    let timeoutId;

    async function monitorBackend() {
      await checkBackend();

      if (!cancelled) {
        timeoutId = setTimeout(monitorBackend, RETRY_INTERVAL);
      }
    }

    monitorBackend();

    return () => {
      cancelled = true;
      clearTimeout(timeoutId);
    };
  }, [checkBackend]);

  return (
    <BackendContext.Provider
      value={{
        status,
        isAvailable: status === 'available',
        isChecking: status === 'checking',
        availabilityRevision,
        checkBackend,
      }}
    >
      {children}
    </BackendContext.Provider>
  );
}

export default BackendContext;
