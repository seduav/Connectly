import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import axios from 'axios';

import { API_CONFIG, API_ENDPOINTS } from '../constants/apiConstants';
import { STORAGE_KEYS } from '../constants/storageConstants';

const mockApi = vi.hoisted(() => {
  const instance = vi.fn();

  instance.get = vi.fn();
  instance.post = vi.fn();

  instance.interceptors = {
    request: {
      use: vi.fn(),
    },
    response: {
      use: vi.fn(),
    },
  };

  return instance;
});

vi.mock('axios', () => ({
  default: {
    create: vi.fn(() => mockApi),
  },
}));

describe('API service', () => {
  let invalidateAuthSession;
  let refreshAccessToken;

  let requestInterceptor;
  let requestErrorInterceptor;
  let responseInterceptor;
  let responseErrorInterceptor;

  beforeEach(async () => {
    vi.resetModules();

    mockApi.mockReset();
    mockApi.get.mockReset();
    mockApi.post.mockReset();

    mockApi.interceptors.request.use.mockReset();
    mockApi.interceptors.response.use.mockReset();

    localStorage.clear();

    const interceptorHandlers = {
      request: null,
      requestError: null,
      response: null,
      responseError: null,
    };

    mockApi.interceptors.request.use.mockImplementation((success, error) => {
      interceptorHandlers.request = success;
      interceptorHandlers.requestError = error;
    });

    mockApi.interceptors.response.use.mockImplementation((success, error) => {
      interceptorHandlers.response = success;
      interceptorHandlers.responseError = error;
    });

    const apiModule = await import('./api');

    invalidateAuthSession = apiModule.invalidateAuthSession;
    refreshAccessToken = apiModule.refreshAccessToken;

    requestInterceptor = interceptorHandlers.request;
    requestErrorInterceptor = interceptorHandlers.requestError;
    responseInterceptor = interceptorHandlers.response;
    responseErrorInterceptor = interceptorHandlers.responseError;

    invalidateAuthSession();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('creates an Axios instance with the correct configuration', () => {
    expect(axios.create).toHaveBeenCalledWith({
      baseURL: API_CONFIG.BASE_URL,
      timeout: API_CONFIG.TIMEOUT,
      withCredentials: true,
      headers: API_CONFIG.HEADERS,
    });
  });

  it('registers request and response interceptors', () => {
    expect(requestInterceptor).toBeTypeOf('function');
    expect(responseInterceptor).toBeTypeOf('function');
    expect(responseErrorInterceptor).toBeTypeOf('function');
  });

  it('adds the access token to outgoing requests', () => {
    localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, 'test-access-token');

    const result = requestInterceptor({ headers: {} });

    expect(result.headers.Authorization).toBe('Bearer test-access-token');

    expect(result._hadAuthToken).toBe(true);
  });

  it('does not add Authorization when no token exists', () => {
    const result = requestInterceptor({ headers: {} });

    expect(result.headers.Authorization).toBeUndefined();
    expect(result._hadAuthToken).toBeUndefined();
  });

  it('does not add Authorization when skipAuthToken is true', () => {
    localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, 'test-access-token');

    const result = requestInterceptor({
      headers: {},
      skipAuthToken: true,
    });

    expect(result.headers.Authorization).toBeUndefined();
  });

  it('creates headers when they are missing', () => {
    const result = requestInterceptor({});

    expect(result.headers).toEqual({});
  });

  it('rejects request interceptor errors', async () => {
    const error = new Error('Request failed');

    await expect(requestErrorInterceptor(error)).rejects.toThrow('Request failed');
  });

  it('requests a CSRF token before refreshing the access token', async () => {
    mockApi.get.mockResolvedValue({
      data: { token: 'csrf-token' },
    });

    mockApi.post.mockResolvedValue({
      data: { accessToken: 'new-access-token' },
    });

    const token = await refreshAccessToken();

    expect(mockApi.get).toHaveBeenCalledWith(API_ENDPOINTS.CSRF, {
      skipAuthRefresh: true,
      skipAuthToken: true,
    });

    expect(token).toBe('new-access-token');
  });

  it('sends the CSRF token when refreshing authentication', async () => {
    mockApi.get.mockResolvedValue({
      data: { token: 'csrf-token' },
    });

    mockApi.post.mockResolvedValue({
      data: { accessToken: 'new-access-token' },
    });

    await refreshAccessToken();

    expect(mockApi.post).toHaveBeenCalledWith(
      API_ENDPOINTS.REFRESH,
      {},
      {
        headers: {
          'X-XSRF-TOKEN': 'csrf-token',
        },
        skipAuthRefresh: true,
        skipAuthToken: true,
      },
    );
  });

  it('stores the new access token in localStorage', async () => {
    mockApi.get.mockResolvedValue({
      data: { token: 'csrf-token' },
    });

    mockApi.post.mockResolvedValue({
      data: { accessToken: 'new-access-token' },
    });

    await refreshAccessToken();

    expect(localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN)).toBe('new-access-token');
  });

  it('rejects when refresh response does not contain an access token', async () => {
    mockApi.get.mockResolvedValue({
      data: { token: 'csrf-token' },
    });

    mockApi.post.mockResolvedValue({
      data: {},
    });

    await expect(refreshAccessToken()).rejects.toThrow('Unable to refresh authentication');
  });

  it('rejects when retrieving the CSRF token fails', async () => {
    mockApi.get.mockRejectedValue(new Error('CSRF request failed'));

    await expect(refreshAccessToken()).rejects.toThrow('CSRF request failed');
  });

  it('rejects when refreshing the access token fails', async () => {
    mockApi.get.mockResolvedValue({
      data: { token: 'csrf-token' },
    });

    mockApi.post.mockRejectedValue(new Error('Refresh failed'));

    await expect(refreshAccessToken()).rejects.toThrow('Refresh failed');
  });

  it('shares one refresh operation between concurrent requests', async () => {
    let resolveRefresh;

    mockApi.get.mockResolvedValue({
      data: { token: 'csrf-token' },
    });

    mockApi.post.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveRefresh = resolve;
        }),
    );

    const firstRequest = refreshAccessToken();
    const secondRequest = refreshAccessToken();

    await Promise.resolve();

    expect(mockApi.get).toHaveBeenCalledTimes(1);
    expect(mockApi.post).toHaveBeenCalledTimes(1);

    resolveRefresh({
      data: { accessToken: 'shared-access-token' },
    });

    const results = await Promise.all([firstRequest, secondRequest]);

    expect(results).toEqual(['shared-access-token', 'shared-access-token']);
  });

  it('returns successful responses unchanged', () => {
    const response = {
      data: { message: 'Success' },
      status: 200,
    };

    expect(responseInterceptor(response)).toBe(response);
  });

  it('rejects network errors without a response', async () => {
    const error = new Error('Network error');

    await expect(responseErrorInterceptor(error)).rejects.toThrow('Network error');
  });

  it('rejects errors without request configuration', async () => {
    const error = {
      response: { status: 401 },
    };

    await expect(responseErrorInterceptor(error)).rejects.toEqual(error);
  });

  it('does not refresh the token for non-401 errors', async () => {
    const error = {
      response: { status: 500 },
      config: { url: '/api/posts' },
    };

    await expect(responseErrorInterceptor(error)).rejects.toEqual(error);

    expect(mockApi.get).not.toHaveBeenCalled();
  });

  it('does not refresh when the request had no access token', async () => {
    const error = {
      response: { status: 401 },
      config: {
        url: '/api/posts',
        headers: {},
      },
    };

    await expect(responseErrorInterceptor(error)).rejects.toEqual(error);

    expect(mockApi.get).not.toHaveBeenCalled();
  });

  it('does not refresh when skipAuthRefresh is enabled', async () => {
    const error = {
      response: { status: 401 },
      config: {
        url: '/api/posts',
        skipAuthRefresh: true,
        _hadAuthToken: true,
      },
    };

    await expect(responseErrorInterceptor(error)).rejects.toEqual(error);

    expect(mockApi.get).not.toHaveBeenCalled();
  });

  it('does not retry a request that has already been retried', async () => {
    const error = {
      response: { status: 401 },
      config: {
        url: '/api/posts',
        _hadAuthToken: true,
        _retry: true,
      },
    };

    await expect(responseErrorInterceptor(error)).rejects.toEqual(error);

    expect(mockApi.get).not.toHaveBeenCalled();
  });

  it('does not refresh authentication for login requests', async () => {
    const error = {
      response: { status: 401 },
      config: {
        url: API_ENDPOINTS.LOGIN,
        _hadAuthToken: true,
      },
    };

    await expect(responseErrorInterceptor(error)).rejects.toEqual(error);

    expect(mockApi.get).not.toHaveBeenCalled();
  });

  it('does not refresh authentication for registration requests', async () => {
    const error = {
      response: { status: 401 },
      config: {
        url: API_ENDPOINTS.REGISTER,
        _hadAuthToken: true,
      },
    };

    await expect(responseErrorInterceptor(error)).rejects.toEqual(error);

    expect(mockApi.get).not.toHaveBeenCalled();
  });

  it('does not refresh authentication for refresh endpoint requests', async () => {
    const error = {
      response: { status: 401 },
      config: {
        url: API_ENDPOINTS.REFRESH,
        _hadAuthToken: true,
      },
    };

    await expect(responseErrorInterceptor(error)).rejects.toEqual(error);

    expect(mockApi.get).not.toHaveBeenCalled();
  });

  it('does not refresh authentication for CSRF endpoint requests', async () => {
    const error = {
      response: { status: 401 },
      config: {
        url: API_ENDPOINTS.CSRF,
        _hadAuthToken: true,
      },
    };

    await expect(responseErrorInterceptor(error)).rejects.toEqual(error);

    expect(mockApi.get).not.toHaveBeenCalled();
  });

  it('refreshes an expired token and retries the original request', async () => {
    localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, 'old-access-token');

    const originalRequest = {
      url: '/api/posts',
      headers: {},
      _hadAuthToken: true,
    };

    mockApi.get.mockResolvedValue({
      data: { token: 'csrf-token' },
    });

    mockApi.post.mockResolvedValue({
      data: { accessToken: 'new-access-token' },
    });

    mockApi.mockResolvedValue({
      data: { message: 'Success' },
    });

    const result = await responseErrorInterceptor({
      response: { status: 401 },
      config: originalRequest,
    });

    expect(mockApi).toHaveBeenCalledWith(
      expect.objectContaining({
        url: '/api/posts',
        _retry: true,
        headers: {
          Authorization: 'Bearer new-access-token',
        },
      }),
    );

    expect(result.data.message).toBe('Success');
  });

  it('rejects when token refresh fails', async () => {
    const originalRequest = {
      url: '/api/posts',
      headers: {},
      _hadAuthToken: true,
    };

    mockApi.get.mockRejectedValue(new Error('Refresh failed'));

    await expect(
      responseErrorInterceptor({
        response: { status: 401 },
        config: originalRequest,
      }),
    ).rejects.toThrow('Refresh failed');
  });

  it('rejects refresh when the authentication session changes', async () => {
    let resolveRefresh;

    mockApi.get.mockResolvedValue({
      data: { token: 'csrf-token' },
    });

    mockApi.post.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveRefresh = resolve;
        }),
    );

    const refreshPromise = refreshAccessToken();

    await Promise.resolve();

    invalidateAuthSession();

    resolveRefresh({
      data: { accessToken: 'new-access-token' },
    });

    await expect(refreshPromise).rejects.toThrow('Authentication session changed during refresh');

    expect(localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN)).toBeNull();
  });

  it('does not retry the original request when the session changes during refresh', async () => {
    let resolveRefresh;

    const originalRequest = {
      url: '/api/posts',
      headers: {},
      _hadAuthToken: true,
    };

    mockApi.get.mockResolvedValue({
      data: { token: 'csrf-token' },
    });

    mockApi.post.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveRefresh = resolve;
        }),
    );

    const requestPromise = responseErrorInterceptor({
      response: { status: 401 },
      config: originalRequest,
    });

    await Promise.resolve();

    invalidateAuthSession();

    resolveRefresh({
      data: { accessToken: 'new-access-token' },
    });

    await expect(requestPromise).rejects.toThrow();

    expect(mockApi).not.toHaveBeenCalled();
  });

  it('exports invalidateAuthSession as a function', () => {
    expect(typeof invalidateAuthSession).toBe('function');
  });

  it('exports refreshAccessToken as a function', () => {
    expect(typeof refreshAccessToken).toBe('function');
  });
});
