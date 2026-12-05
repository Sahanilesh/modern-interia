import { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../services/api.js';
import * as authService from '../services/authService.js';

export const AuthContext = createContext(null);

const SESSION_ENDED_MESSAGE = 'Your session has ended. Please sign in again.';

/**
 * Holds the logged-in admin (or null). On mount it asks the server who is
 * logged in, because the HTTP-only cookie is invisible to JavaScript.
 *
 * While signed in, any API response with status 401 (expired or revoked
 * session, e.g. after logging out on another device or a password reset)
 * signs the dashboard out and shows a notice on the login page.
 *
 * It is mounted only around /admin routes, so public visitors never trigger
 * an authentication request.
 */
export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [status, setStatus] = useState('checking'); // 'checking' | 'ready'
  const [sessionNotice, setSessionNotice] = useState('');
  const adminRef = useRef(null);

  useEffect(() => {
    adminRef.current = admin;
  }, [admin]);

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

  // Sign out locally when the server rejects the session mid-use.
  useEffect(() => {
    const interceptorId = api.interceptors.response.use(undefined, (error) => {
      const isLoginRequest = error?.config?.url === '/auth/login';
      if (error?.response?.status === 401 && !isLoginRequest && adminRef.current) {
        adminRef.current = null;
        setAdmin(null);
        setSessionNotice(SESSION_ENDED_MESSAGE);
      }
      return Promise.reject(error);
    });
    return () => api.interceptors.response.eject(interceptorId);
  }, []);

  const login = useCallback(async (credentials) => {
    const loggedIn = await authService.login(credentials);
    setSessionNotice('');
    setAdmin(loggedIn);
    return loggedIn;
  }, []);

  /** Ends the session on the server (revoking it on every device) and locally. */
  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      adminRef.current = null;
      setAdmin(null);
    }
  }, []);

  const value = useMemo(
    () => ({
      admin,
      isAuthenticated: Boolean(admin),
      isChecking: status === 'checking',
      sessionNotice,
      login,
      logout,
    }),
    [admin, status, sessionNotice, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
