import { api, clearCsrfToken } from './api';
import type { AdminUser } from '../types';

/** Session-based administrator authentication endpoints. */
export const authService = {
  async login(username: string, password: string): Promise<AdminUser> {
    const response = await api.post<AdminUser>('/admin/auth/login', { username, password });
    // The backend rotates/clears the CSRF token on login; fetch a fresh one on the next mutation.
    clearCsrfToken();
    return response.data;
  },

  async logout(): Promise<void> {
    try {
      await api.post('/admin/auth/logout');
    } finally {
      clearCsrfToken();
    }
  },

  async me(): Promise<AdminUser> {
    const response = await api.get<AdminUser>('/admin/auth/me');
    return response.data;
  },
};
