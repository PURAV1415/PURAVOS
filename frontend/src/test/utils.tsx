import { render, type RenderResult } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { ReactElement } from 'react';
import { ToastProvider } from '../context/ToastContext';

/** Renders UI inside a ToastProvider. */
export function renderWithToast(ui: ReactElement): RenderResult {
  return render(<ToastProvider>{ui}</ToastProvider>);
}

/** Renders UI inside a MemoryRouter (initial route) and a ToastProvider. */
export function renderWithRouter(ui: ReactElement, { route = '/' }: { route?: string } = {}): RenderResult {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <ToastProvider>{ui}</ToastProvider>
    </MemoryRouter>,
  );
}

/**
 * Builds an Axios-shaped error so `axios.isAxiosError` / `getErrorMessage` / `isUnauthorized`
 * treat it like a real failed HTTP response.
 */
export function apiError(
  status: number,
  message: string,
  fieldErrors?: Record<string, string>,
): Error & { isAxiosError: true; response: { status: number; data: Record<string, unknown> } } {
  return Object.assign(new Error(message), {
    isAxiosError: true as const,
    response: {
      status,
      data: { status, message, ...(fieldErrors ? { fieldErrors } : {}) },
    },
  });
}
