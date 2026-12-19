import { AxiosError, AxiosHeaders, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  api,
  clearCsrfToken,
  fetchCsrfToken,
  getErrorMessage,
  getErrorStatus,
  getFieldErrors,
  isCanceled,
  isNetworkError,
  isUnauthorized,
} from './api';

type Adapter = (config: InternalAxiosRequestConfig) => Promise<AxiosResponse>;

function ok(config: InternalAxiosRequestConfig, data: unknown, status = 200): AxiosResponse {
  return {
    data,
    status,
    statusText: 'OK',
    headers: new AxiosHeaders(),
    config,
  };
}

function fail(config: InternalAxiosRequestConfig, status: number, data: unknown): AxiosError {
  return new AxiosError(
    `Request failed with status code ${status}`,
    status >= 500 ? 'ERR_BAD_RESPONSE' : 'ERR_BAD_REQUEST',
    config,
    {},
    {
      data,
      status,
      statusText: 'Error',
      headers: new AxiosHeaders(),
      config,
    },
  );
}

const originalAdapter = api.defaults.adapter;

describe('api error helpers', () => {
  it('prefers the server message and falls back by error type', () => {
    expect(getErrorMessage(fail({} as InternalAxiosRequestConfig, 400, { message: 'Name is required.' }))).toBe(
      'Name is required.',
    );
    expect(getErrorMessage(fail({} as InternalAxiosRequestConfig, 500, {}))).toBe(
      'The service ran into a problem. Please try again in a moment.',
    );
    const network = new AxiosError('Network Error', 'ERR_NETWORK', undefined, {});
    expect(getErrorMessage(network)).toBe(
      'Unable to reach the PURAV.OS service. Please check your connection and try again.',
    );
    expect(getErrorMessage(new Error('Boom'), 'fallback')).toBe('Boom');
    expect(getErrorMessage('not an error', 'fallback')).toBe('fallback');
  });

  it('extracts field errors and classifies statuses', () => {
    const validation = fail({} as InternalAxiosRequestConfig, 400, {
      message: 'Validation failed.',
      fieldErrors: { email: 'must be a well-formed email address' },
    });
    expect(getFieldErrors(validation)).toEqual({ email: 'must be a well-formed email address' });
    expect(getFieldErrors(new Error('plain'))).toEqual({});
    expect(getErrorStatus(validation)).toBe(400);
    expect(getErrorStatus(new Error('plain'))).toBeUndefined();
    expect(isUnauthorized(fail({} as InternalAxiosRequestConfig, 401, {}))).toBe(true);
    expect(isUnauthorized(validation)).toBe(false);

    const network = new AxiosError('Network Error', 'ERR_NETWORK', undefined, {});
    expect(isNetworkError(network)).toBe(true);
    expect(isNetworkError(validation)).toBe(false);

    const canceled = Object.assign(new Error('canceled'), { name: 'CanceledError' });
    expect(isCanceled(canceled)).toBe(true);
    expect(isCanceled(validation)).toBe(false);
  });
});

describe('CSRF and Axios interceptors', () => {
  beforeEach(() => {
    clearCsrfToken();
  });

  afterEach(() => {
    api.defaults.adapter = originalAdapter;
    clearCsrfToken();
  });

  it('fetches the CSRF token once for concurrent callers', async () => {
    const adapter = vi.fn<Adapter>(async (config) => ok(config, { token: 'token-1', headerName: 'X-XSRF-TOKEN' }));
    api.defaults.adapter = adapter;

    const [first, second] = await Promise.all([fetchCsrfToken(), fetchCsrfToken()]);
    expect(first).toBe('token-1');
    expect(second).toBe('token-1');
    expect(adapter).toHaveBeenCalledTimes(1);
    expect((await fetchCsrfToken()).valueOf()).toBe('token-1');
    expect(adapter).toHaveBeenCalledTimes(1);
    expect(adapter.mock.calls[0][0].url).toBe('/csrf');
  });

  it('attaches the CSRF header to mutating admin requests', async () => {
    const calls: InternalAxiosRequestConfig[] = [];
    api.defaults.adapter = vi.fn<Adapter>(async (config) => {
      calls.push(config);
      if (config.url === '/csrf') {
        return ok(config, { token: 'admin-token', headerName: 'X-XSRF-TOKEN' });
      }
      return ok(config, { id: 1, name: 'Rust' }, 201);
    });

    const response = await api.post('/admin/skills', { name: 'Rust' });

    expect(response.status).toBe(201);
    expect(calls.map((call) => `${call.method?.toUpperCase()} ${call.url}`)).toEqual([
      'GET /csrf',
      'POST /admin/skills',
    ]);
    expect(calls[1].headers.get('X-XSRF-TOKEN')).toBe('admin-token');
    // The CSRF token is cached and reused for the next mutation.
    await api.delete('/admin/skills/1');
    expect(calls.filter((call) => call.url === '/csrf')).toHaveLength(1);
    expect(calls[2].headers.get('X-XSRF-TOKEN')).toBe('admin-token');
  });

  it('does not send a CSRF token for the exempt contact endpoint', async () => {
    const calls: InternalAxiosRequestConfig[] = [];
    api.defaults.adapter = vi.fn<Adapter>(async (config) => {
      calls.push(config);
      return ok(config, { message: 'Thanks!' }, 201);
    });

    await api.post('/contact', { name: 'Ada' });

    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe('/contact');
    expect(calls[0].headers.get('X-XSRF-TOKEN')).toBeFalsy();
  });

  it('refreshes a rotated CSRF token once and retries the failed mutation', async () => {
    let tokenCounter = 0;
    const mutationTokens: Array<string | null | undefined> = [];
    api.defaults.adapter = vi.fn<Adapter>(async (config) => {
      if (config.url === '/csrf') {
        tokenCounter += 1;
        return ok(config, { token: `token-${tokenCounter}`, headerName: 'X-XSRF-TOKEN' });
      }
      const sent = config.headers.get('X-XSRF-TOKEN') as string | null | undefined;
      mutationTokens.push(sent);
      if (sent === 'token-1') {
        throw fail(config, 403, { message: 'Invalid CSRF token.' });
      }
      return ok(config, { id: 9, name: 'Go' }, 201);
    });

    const response = await api.post('/admin/skills', { name: 'Go' });

    expect(response.status).toBe(201);
    expect(tokenCounter).toBe(2);
    expect(mutationTokens).toEqual(['token-1', 'token-2']);
  });

  it('does not retry more than once or retry non-CSRF 403 responses', async () => {
    const adapter = vi.fn<Adapter>(async (config) => {
      if (config.url === '/csrf') {
        return ok(config, { token: 'still-invalid', headerName: 'X-XSRF-TOKEN' });
      }
      throw fail(config, 403, { message: 'Invalid CSRF token.' });
    });
    api.defaults.adapter = adapter;

    await expect(api.post('/admin/skills', { name: 'Go' })).rejects.toMatchObject({ response: { status: 403 } });
    // 1 CSRF fetch + initial attempt + 1 refresh + 1 retry.
    expect(adapter).toHaveBeenCalledTimes(4);

    clearCsrfToken();
    adapter.mockClear();
    adapter.mockImplementation(async (config) => {
      if (config.url === '/csrf') {
        return ok(config, { token: 'valid', headerName: 'X-XSRF-TOKEN' });
      }
      throw fail(config, 403, { message: 'Access denied.' });
    });

    await expect(api.post('/admin/skills', { name: 'Go' })).rejects.toMatchObject({ response: { status: 403 } });
    // Only the CSRF fetch + the single attempt: an authorization 403 is surfaced, not retried.
    expect(adapter).toHaveBeenCalledTimes(2);
  });
});
