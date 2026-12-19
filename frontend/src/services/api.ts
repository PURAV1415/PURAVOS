import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import type { ApiErrorBody } from '../types';

/** Base URL of the Spring Boot API (always includes the /api prefix). */
export const API_BASE_URL: string = (
  import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080/api'
).replace(/\/+$/, '');

/** Central Axios instance: sends the session cookie and accepts JSON. */
export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 15000,
  headers: { Accept: 'application/json' },
});

// ---------------------------------------------------------------------------
// CSRF handling (double-submit cookie / header pattern)
// ---------------------------------------------------------------------------

let csrfToken: string | null = null;
let csrfInFlight: Promise<string> | null = null;

/** Fetches (and caches) a CSRF token from GET /api/csrf. Safe to call concurrently. */
export async function fetchCsrfToken(force = false): Promise<string> {
  if (csrfToken && !force) {
    return csrfToken;
  }
  if (!csrfInFlight) {
    csrfInFlight = api
      .get<{ token: string; headerName: string }>('/csrf')
      .then((response) => {
        csrfToken = response.data.token;
        return response.data.token;
      })
      .finally(() => {
        csrfInFlight = null;
      });
  }
  return csrfInFlight;
}

/** Clears the cached token, e.g. after login/logout rotates the cookie. */
export function clearCsrfToken(): void {
  csrfToken = null;
}

const MUTATING_METHODS = new Set(['post', 'put', 'patch', 'delete']);

type RetriableConfig = InternalAxiosRequestConfig & { _csrfRetried?: boolean };

function needsCsrf(url: string | undefined): boolean {
  if (!url) {
    return true;
  }
  // POST /api/contact is the only state-changing endpoint that is CSRF-exempt on the server.
  return !/^\/?contact\/?$/.test(url);
}

let interceptorsInstalled = false;

/** Installs CSRF request/response interceptors exactly once. */
export function installApiInterceptors(): void {
  if (interceptorsInstalled) {
    return;
  }
  interceptorsInstalled = true;

  api.interceptors.request.use(async (config) => {
    const method = (config.method ?? 'get').toLowerCase();
    if (MUTATING_METHODS.has(method) && needsCsrf(config.url)) {
      const token = await fetchCsrfToken();
      config.headers.set('X-XSRF-TOKEN', token);
    }
    return config;
  });

  api.interceptors.response.use(
    (response) => response,
    async (error: AxiosError<ApiErrorBody>) => {
      const config = error.config as RetriableConfig | undefined;
      const method = (config?.method ?? '').toLowerCase();
      const isCsrfFailure =
        error.response?.status === 403 &&
        error.response.data?.message?.toLowerCase().includes('csrf');
      // A rotated/expired CSRF token: refresh it once and retry the original request.
      if (config && isCsrfFailure && !config._csrfRetried && MUTATING_METHODS.has(method)) {
        config._csrfRetried = true;
        try {
          clearCsrfToken();
          const token = await fetchCsrfToken(true);
          config.headers.set('X-XSRF-TOKEN', token);
          return api.request(config);
        } catch {
          // Fall through and surface the original error.
        }
      }
      return Promise.reject(error);
    },
  );
}

installApiInterceptors();

// ---------------------------------------------------------------------------
// Error helpers
// ---------------------------------------------------------------------------

export function getApiErrorBody(error: unknown): ApiErrorBody | undefined {
  if (axios.isAxiosError<ApiErrorBody>(error)) {
    return error.response?.data;
  }
  return undefined;
}

/** Extracts a human-readable message from an API or network error. */
export function getErrorMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  const body = getApiErrorBody(error);
  if (body?.message) {
    return body.message;
  }
  if (axios.isAxiosError(error)) {
    if (!error.response) {
      return 'Unable to reach the PURAV.OS service. Please check your connection and try again.';
    }
    if (error.response.status >= 500) {
      return 'The service ran into a problem. Please try again in a moment.';
    }
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

export function getFieldErrors(error: unknown): Record<string, string> {
  return getApiErrorBody(error)?.fieldErrors ?? {};
}

export function getErrorStatus(error: unknown): number | undefined {
  return axios.isAxiosError(error) ? error.response?.status : undefined;
}

export function isUnauthorized(error: unknown): boolean {
  return getErrorStatus(error) === 401;
}

export function isCanceled(error: unknown): boolean {
  return axios.isCancel(error) || (error instanceof Error && error.name === 'CanceledError');
}

export function isNetworkError(error: unknown): boolean {
  return axios.isAxiosError(error) && !error.response;
}
