import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { render, screen, act, waitFor } from '@testing-library/react';

import { BackendProvider } from './BackendProvider';

import { useBackend } from '../hooks/useBackend';

function BackendConsumer() {
  const { status, isAvailable, isChecking, availabilityRevision, checkBackend } = useBackend();

  return (
    <div>
      <span data-testid="status">{status}</span>

      <span data-testid="available">{String(isAvailable)}</span>

      <span data-testid="checking">{String(isChecking)}</span>

      <span data-testid="revision">{availabilityRevision}</span>

      <button onClick={checkBackend}>Check backend</button>
    </div>
  );
}

function renderBackendProvider() {
  return render(
    <BackendProvider>
      <BackendConsumer />
    </BackendProvider>,
  );
}

describe('BackendProvider', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  // Initial state

  it('initializes with checking status', () => {
    fetch.mockReturnValue(new Promise(() => {}));

    renderBackendProvider();

    expect(screen.getByTestId('status')).toHaveTextContent('checking');

    expect(screen.getByTestId('available')).toHaveTextContent('false');

    expect(screen.getByTestId('checking')).toHaveTextContent('true');
  });

  // Successful health check

  it('sets status to available when backend responds successfully', async () => {
    fetch.mockResolvedValue({
      ok: true,
    });

    renderBackendProvider();

    await waitFor(() => {
      expect(screen.getByTestId('status')).toHaveTextContent('available');
    });

    expect(screen.getByTestId('available')).toHaveTextContent('true');

    expect(screen.getByTestId('checking')).toHaveTextContent('false');
  });

  it('increments availabilityRevision when backend becomes available', async () => {
    fetch.mockResolvedValue({
      ok: true,
    });

    renderBackendProvider();

    await waitFor(() => {
      expect(screen.getByTestId('revision')).toHaveTextContent('1');
    });
  });

  it('calls the health check endpoint using GET', async () => {
    fetch.mockResolvedValue({
      ok: true,
    });

    renderBackendProvider();

    await waitFor(() => {
      expect(fetch).toHaveBeenCalled();
    });

    expect(fetch).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        method: 'GET',
        cache: 'no-store',
        signal: expect.any(AbortSignal),
      }),
    );
  });

  // Failed health checks

  it('sets status to unavailable when backend responds unsuccessfully', async () => {
    fetch.mockResolvedValue({
      ok: false,
    });

    renderBackendProvider();

    await waitFor(() => {
      expect(screen.getByTestId('status')).toHaveTextContent('unavailable');
    });

    expect(screen.getByTestId('available')).toHaveTextContent('false');
  });

  it('sets status to unavailable when fetch throws an error', async () => {
    fetch.mockRejectedValue(new Error('Network error'));

    renderBackendProvider();

    await waitFor(() => {
      expect(screen.getByTestId('status')).toHaveTextContent('unavailable');
    });
  });

  it('does not throw when backend is unavailable', async () => {
    fetch.mockRejectedValue(new Error('Connection refused'));

    expect(() => renderBackendProvider()).not.toThrow();

    await waitFor(() => {
      expect(screen.getByTestId('status')).toHaveTextContent('unavailable');
    });
  });

  // Backend recovery

  it('allows backend to become available after an initial failure', async () => {
    fetch.mockRejectedValueOnce(new Error('Network error')).mockResolvedValueOnce({ ok: true });

    renderBackendProvider();

    await waitFor(() => {
      expect(screen.getByTestId('status')).toHaveTextContent('unavailable');
    });

    await act(async () => {
      screen
        .getByRole('button', {
          name: 'Check backend',
        })
        .click();
    });

    await waitFor(() => {
      expect(screen.getByTestId('status')).toHaveTextContent('available');
    });

    expect(screen.getByTestId('available')).toHaveTextContent('true');
  });

  it('increments availabilityRevision when backend recovers', async () => {
    fetch.mockRejectedValueOnce(new Error('Network error')).mockResolvedValueOnce({ ok: true });

    renderBackendProvider();

    await waitFor(() => {
      expect(screen.getByTestId('status')).toHaveTextContent('unavailable');
    });

    await act(async () => {
      screen
        .getByRole('button', {
          name: 'Check backend',
        })
        .click();
    });

    await waitFor(() => {
      expect(screen.getByTestId('revision')).toHaveTextContent('1');
    });
  });

  it('does not increment availabilityRevision when backend remains available', async () => {
    fetch.mockResolvedValue({ ok: true });

    renderBackendProvider();

    await waitFor(() => {
      expect(screen.getByTestId('status')).toHaveTextContent('available');
    });

    expect(screen.getByTestId('revision')).toHaveTextContent('1');

    await act(async () => {
      screen
        .getByRole('button', {
          name: 'Check backend',
        })
        .click();
    });

    expect(screen.getByTestId('revision')).toHaveTextContent('1');
  });

  // Request deduplication

  it('reuses an existing health check request instead of creating another', async () => {
    let resolveRequest;

    fetch.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveRequest = resolve;
        }),
    );

    renderBackendProvider();

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledTimes(1);
    });

    act(() => {
      screen
        .getByRole('button', {
          name: 'Check backend',
        })
        .click();
    });

    expect(fetch).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveRequest({ ok: true });
    });

    expect(screen.getByTestId('status')).toHaveTextContent('available');
  });

  // Manual health check

  it('returns true when a manual health check succeeds', async () => {
    fetch.mockResolvedValue({ ok: true });

    renderBackendProvider();

    await waitFor(() => {
      expect(screen.getByTestId('status')).toHaveTextContent('available');
    });

    expect(fetch).toHaveBeenCalled();
  });

  it('returns false when a manual health check fails', async () => {
    fetch.mockResolvedValueOnce({ ok: true }).mockResolvedValueOnce({ ok: false });

    renderBackendProvider();

    await waitFor(() => {
      expect(screen.getByTestId('status')).toHaveTextContent('available');
    });

    await act(async () => {
      screen
        .getByRole('button', {
          name: 'Check backend',
        })
        .click();
    });

    await waitFor(() => {
      expect(screen.getByTestId('status')).toHaveTextContent('unavailable');
    });
  });
});
