import { useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage, getFieldErrors, isUnauthorized } from '../services/api';

export interface AdminErrorInfo {
  message: string;
  fieldErrors: Record<string, string>;
}

/**
 * Normalises API errors for admin screens. A 401 means the server-side session has
 * expired or been revoked, so local auth state is cleared and ProtectedRoute redirects
 * to the login page.
 */
export function useAdminErrorHandler(): (error: unknown, fallback?: string) => AdminErrorInfo {
  const { expire } = useAuth();
  return useCallback(
    (error: unknown, fallback?: string): AdminErrorInfo => {
      if (isUnauthorized(error)) {
        expire();
      }
      return {
        message: getErrorMessage(error, fallback ?? 'Something went wrong. Please try again.'),
        fieldErrors: getFieldErrors(error),
      };
    },
    [expire],
  );
}
