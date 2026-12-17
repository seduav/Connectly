import { createContext, useCallback, useEffect, useRef, useState } from 'react';

const BackendContext = createContext(null);

const HEALTH_CHECK_URL = import.meta.env.VITE_HEALTH_CHECK_URL || '/health';

const RETRY_INTERVAL = 5000;
const HEALTH_CHECK_TIMEOUT = 5000;

export function BackendProvider({ children }) {
  const [status, setStatus] = useState('checking');
  const [availabilityRevision, setAvailabilityRevision] = useState(0);

  const requestRef = useRef(null);
  const mountedRef = useRef(false);
  const requestVersionRef = useRef(0);

  const checkBackend = useCallback(async () => {
    if (requestRef.current) {
      return requestRef.current;
    }

    const requestVersion = ++requestVersionRef.current;

    const request = (async () => {
      const controller = new AbortController();

      const timeoutId = setTimeout(() => controller.abort(), HEALTH_CHECK_TIMEOUT);

      try {
        const response = await fetch(HEALTH_CHECK_URL, {
          method: 'GET',
          cache: 'no-store',
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error('Backend health check failed');
        }

        if (mountedRef.current && requestVersion === requestVersionRef.current) {
          setStatus((current) => {
            if (current !== 'available') {
              setAvailabilityRevision((revision) => revision + 1);
            }

            return 'available';
          });
        }

        return true;
      } catch {
        if (mountedRef.current && requestVersion === requestVersionRef.current) {
          setStatus('unavailable');
        }

        return false;
      } finally {
        clearTimeout(timeoutId);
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

  useEffect(() => {
    mountedRef.current = true;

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
      mountedRef.current = false;

      clearTimeout(timeoutId);

      requestVersionRef.current += 1;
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
