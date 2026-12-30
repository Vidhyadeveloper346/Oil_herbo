import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest, setAuthToken } from '../services/api.ts';
import { StoreConfig, User } from '../types/index.ts';

interface AuthContextValue {
  user: User | null;
  config: StoreConfig | null;
  loading: boolean;
  refreshAuth: () => Promise<void>;
  refreshConfig: () => Promise<void>;
  login: (email: string, password: string) => Promise<User>;
  register: (input: { name: string; email: string; mobile: string; password: string }) => Promise<User>;
  setupFirstAdmin: (input: { name: string; email: string; password: string }) => Promise<User>;
  logout: () => Promise<void>;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [config, setConfig] = useState<StoreConfig | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshConfig = useCallback(async () => {
    try {
      const data = await apiRequest<StoreConfig>('/api/config');
      setConfig(data);
    } catch {
      // Keep previous config
    }
  }, []);

  const refreshAuth = useCallback(async () => {
    try {
      const data = await apiRequest<{ user: User | null }>('/api/auth/me');
      setUser(data.user);
    } catch {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    (async () => {
      await Promise.all([refreshConfig(), refreshAuth()]);
      setLoading(false);
    })();
  }, [refreshConfig, refreshAuth]);

  const login = async (email: string, password: string): Promise<User> => {
    const data = await apiRequest<{ user: User; token: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setAuthToken(data.token);
    setUser(data.user);
    await apiRequest('/api/cart/merge', { method: 'POST', body: JSON.stringify({}) }).catch(() => {});
    return data.user;
  };

  const register = async (input: { name: string; email: string; mobile: string; password: string }): Promise<User> => {
    const data = await apiRequest<{ user: User; token: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    setAuthToken(data.token);
    setUser(data.user);
    await apiRequest('/api/cart/merge', { method: 'POST', body: JSON.stringify({}) }).catch(() => {});
    return data.user;
  };

  const setupFirstAdmin = async (input: { name: string; email: string; password: string }): Promise<User> => {
    const data = await apiRequest<{ user: User; token: string }>('/api/auth/admin-setup', {
      method: 'POST',
      body: JSON.stringify(input),
    });
    setAuthToken(data.token);
    setUser(data.user);
    await refreshConfig();
    return data.user;
  };

  const logout = async () => {
    await apiRequest('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setAuthToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        config,
        loading,
        refreshAuth,
        refreshConfig,
        login,
        register,
        setupFirstAdmin,
        logout,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
