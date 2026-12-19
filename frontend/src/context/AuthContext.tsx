import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { authService } from '../services/authService';
import { isUnauthorized } from '../services/api';
import type { AdminUser } from '../types';

type AuthStatus = 'loading' | 'authenticated' | 'anonymous';

interface AuthContextValue {
  user: AdminUser | null;
  status: AuthStatus;
  login: (username: string, password: string) => Promise<AdminUser>;
  logout: () => Promise<void>;
  /** Re-checks the server session (returns the current user or null). */
  refresh: () => Promise<AdminUser | null>;
  /** Marks the session as gone after the API answered 401. */
  expire: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Session-based admin auth state. The browser never stores credentials or tokens:
 * the server-side session is referenced by an HttpOnly cookie, verified via /me.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [status, setStatus] = useState<AuthStatus>('loading');

  const refresh = useCallback(async (): Promise<AdminUser | null> => {
    try {
      const me = await authService.me();
      setUser(me);
      setStatus('authenticated');
      return me;
    } catch (error) {
      setUser(null);
      setStatus('anonymous');
      if (!isUnauthorized(error)) {
        // Network failures also leave the visitor unauthenticated on the client; login will surface the reason.
        return null;
      }
      return null;
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const login = useCallback(async (username: string, password: string): Promise<AdminUser> => {
    const loggedIn = await authService.login(username, password);
    setUser(loggedIn);
    setStatus('authenticated');
    return loggedIn;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // Even if the network call fails, drop local auth state so the login screen is shown.
    } finally {
      setUser(null);
      setStatus('anonymous');
    }
  }, []);

  const expire = useCallback(() => {
    setUser(null);
    setStatus('anonymous');
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, status, login, logout, refresh, expire }),
    [expire, login, logout, refresh, status, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside <AuthProvider>.');
  }
  return context;
}
