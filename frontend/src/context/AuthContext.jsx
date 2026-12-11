import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { clearToken, getMe, getToken, loginUser, registerUser, setToken } from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setTokenState] = useState(() => getToken());
  const [loading, setLoading] = useState(Boolean(getToken()));

  // Restore the logged-in user on initial load if a token is stored
  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function restoreSession() {
      const savedToken = getToken();
      if (!savedToken) {
        if (active) setLoading(false);
        return;
      }

      try {
        const data = await getMe({ signal: controller.signal });
        if (active) {
          setUser(data.user);
          setTokenState(savedToken);
        }
      } catch (err) {
        if (!active || err.name === 'AbortError') return;
        // Only discard the stored token on an explicit 401 unauthorized response
        if (err.status === 401) {
          clearToken();
          setUser(null);
          setTokenState(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    restoreSession();
    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  const login = useCallback(async (credentials) => {
    const data = await loginUser(credentials);
    setToken(data.token);
    setTokenState(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const data = await registerUser(payload);
    setToken(data.token);
    setTokenState(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(() => {
    clearToken();
    setTokenState(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return context;
}
