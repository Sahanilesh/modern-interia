import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import * as authService from '../services/authService.js';

export const AuthContext = createContext(null);

/**
 * Holds the logged-in admin (or null). On mount it asks the server who is
 * logged in, because the HTTP-only cookie is invisible to JavaScript.
 *
 * It is mounted only around /admin routes, so public visitors never trigger
 * an authentication request.
 */
export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [status, setStatus] = useState('checking'); // 'checking' | 'ready'

  useEffect(() => {
    let cancelled = false;
    authService
      .fetchCurrentAdmin()
      .then((current) => !cancelled && setAdmin(current))
      .catch(() => !cancelled && setAdmin(null))
      .finally(() => !cancelled && setStatus('ready'));
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (credentials) => {
    const loggedIn = await authService.login(credentials);
    setAdmin(loggedIn);
    return loggedIn;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      setAdmin(null);
    }
  }, []);

  const value = useMemo(
    () => ({ admin, isAuthenticated: Boolean(admin), isChecking: status === 'checking', login, logout }),
    [admin, status, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
