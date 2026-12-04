import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, setUnauthorizedHandler, tokenStore } from '../services/api.js';
import { decodeToken } from '../utils/token.js';
import { AuthContext } from './auth-context.js';

function loadSession() {
  const token = tokenStore.get();
  if (!token) return null;
  const user = decodeToken(token);
  if (!user) tokenStore.clear();
  return user;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(loadSession);

  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  // Keep every open tab in step when the token changes in another tab.
  useEffect(() => {
    function onStorage(e) {
      if (e.key === 'token' || e.key === null) setUser(loadSession());
    }
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const startSession = useCallback((token) => {
    const decoded = decodeToken(token);
    if (!decoded) throw new Error('Received an invalid session token.');
    tokenStore.set(token);
    setUser(decoded);
    return decoded;
  }, []);

  const login = useCallback(async (email, password) => {
    const data = await api.post('/auth/login', { email, password }, { auth: false });
    return startSession(data.access_token);
  }, [startSession]);

  const register = useCallback(async ({ name, email, password }) => {
    const data = await api.post('/auth/register', { name, email, password }, { auth: false });
    return startSession(data.access_token);
  }, [startSession]);

  const value = useMemo(() => ({
    user,
    isAuthenticated: Boolean(user),
    isLibrarian: user?.role === 'LIBRARIAN',
    login,
    register,
    logout,
  }), [user, login, register, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}