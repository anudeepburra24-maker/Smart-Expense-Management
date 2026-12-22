import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../api/client';
import { useTheme } from './ThemeContext';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('fintrack_token'));
  const [loading, setLoading] = useState(true);
  const { setTheme } = useTheme();

  const applySession = useCallback(
    (nextToken, nextUser) => {
      if (nextToken) {
        localStorage.setItem('fintrack_token', nextToken);
        setToken(nextToken);
      }
      if (nextUser) {
        setUser(nextUser);
        if (nextUser.theme === 'light' || nextUser.theme === 'dark') {
          setTheme(nextUser.theme);
        }
      }
    },
    [setTheme]
  );

  const logout = useCallback(() => {
    localStorage.removeItem('fintrack_token');
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    let active = true;
    async function loadSession() {
      const savedToken = localStorage.getItem('fintrack_token');
      if (!savedToken) {
        if (active) setLoading(false);
        return;
      }
      try {
        const { data } = await api.get('/auth/me');
        if (active && data.user) {
          setUser(data.user);
          if (data.user.theme === 'light' || data.user.theme === 'dark') {
            setTheme(data.user.theme);
          }
        }
      } catch {
        if (active) logout();
      } finally {
        if (active) setLoading(false);
      }
    }
    loadSession();

    const handleUnauthorized = () => logout();
    window.addEventListener('fintrack:unauthorized', handleUnauthorized);
    return () => {
      active = false;
      window.removeEventListener('fintrack:unauthorized', handleUnauthorized);
    };
  }, [logout, setTheme]);

  const login = async (credentials) => {
    const { data } = await api.post('/auth/login', credentials);
    applySession(data.token, data.user);
    return data.user;
  };

  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    applySession(data.token, data.user);
    return data.user;
  };

  const demoLogin = async () => {
    const { data } = await api.post('/auth/demo');
    applySession(data.token, data.user);
    return data.user;
  };

  const updateUser = (nextUser) => {
    setUser(nextUser);
    if (nextUser?.theme === 'light' || nextUser?.theme === 'dark') {
      setTheme(nextUser.theme);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(token && user),
        login,
        register,
        demoLogin,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
