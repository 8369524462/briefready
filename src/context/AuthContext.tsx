import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { AuthUser, UserSettings } from '../../shared/schemas';
import { ApiRequestError, apiRequest } from '../services/apiClient';
import { useTheme } from './ThemeContext';

interface AuthContextValue {
  user: AuthUser | null;
  authReady: boolean;
  settings: UserSettings | null;
  register: (input: {
    fullName: string;
    email: string;
    password: string;
    confirmPassword: string;
  }) => Promise<void>;
  login: (input: {
    email: string;
    password: string;
    rememberMe?: boolean;
  }) => Promise<void>;
  logout: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<string>;
  resetPassword: (input: {
    token: string;
    password: string;
    confirmPassword: string;
  }) => Promise<string>;
  refreshSession: () => Promise<void>;
  updateUserProfile: (fullName: string, photoURL?: string) => Promise<void>;
  updateUserSettings: (next: Omit<UserSettings, 'userId' | 'updatedAt'>) => Promise<void>;
  deleteAccount: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const { setTheme } = useTheme();

  const refreshSession = useCallback(async () => {
    try {
      const data = await apiRequest<{ user: AuthUser; settings: UserSettings }>('/api/auth/me');
      setUser(data.user);
      setSettings(data.settings);
      if (data.settings?.theme) {
        setTheme(data.settings.theme);
      }
    } catch (err) {
      if (err instanceof ApiRequestError && err.status === 401) {
        setUser(null);
        setSettings(null);
      } else {
        console.error('Session check failed:', err);
        setUser(null);
        setSettings(null);
      }
    } finally {
      setAuthReady(true);
    }
  }, [setTheme]);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  const register = useCallback(
    async (input: {
      fullName: string;
      email: string;
      password: string;
      confirmPassword: string;
    }) => {
      const data = await apiRequest<{ user: AuthUser; settings: UserSettings }>(
        '/api/auth/register',
        {
          method: 'POST',
          body: input,
        }
      );
      setUser(data.user);
      setSettings(data.settings);
      if (data.settings?.theme) {
        setTheme(data.settings.theme);
      }
    },
    [setTheme]
  );

  const login = useCallback(
    async (input: { email: string; password: string; rememberMe?: boolean }) => {
      const data = await apiRequest<{ user: AuthUser; settings: UserSettings }>(
        '/api/auth/login',
        {
          method: 'POST',
          body: input,
        }
      );
      setUser(data.user);
      setSettings(data.settings);
      if (data.settings?.theme) {
        setTheme(data.settings.theme);
      }
    },
    [setTheme]
  );

  const logout = useCallback(async () => {
    await apiRequest<{ success: boolean }>('/api/auth/logout', { method: 'POST' });
    setUser(null);
    setSettings(null);
  }, []);

  const requestPasswordReset = useCallback(async (email: string): Promise<string> => {
    const data = await apiRequest<{ success: boolean; message: string }>(
      '/api/auth/forgot-password',
      {
        method: 'POST',
        body: { email },
      }
    );
    return data.message;
  }, []);

  const resetPassword = useCallback(
    async (input: { token: string; password: string; confirmPassword: string }): Promise<string> => {
      const data = await apiRequest<{ success: boolean; message: string }>(
        '/api/auth/reset-password',
        {
          method: 'POST',
          body: input,
        }
      );
      setUser(null);
      setSettings(null);
      return data.message;
    },
    []
  );

  const updateUserProfile = useCallback(async (fullName: string, photoURL?: string) => {
    const data = await apiRequest<{ user: AuthUser }>('/api/auth/profile', {
      method: 'PATCH',
      body: { fullName: fullName.trim(), photoURL: photoURL?.trim() || '' },
    });
    setUser(data.user);
  }, []);

  const updateUserSettings = useCallback(
    async (next: Omit<UserSettings, 'userId' | 'updatedAt'>) => {
      const data = await apiRequest<{ settings: UserSettings }>('/api/settings', {
        method: 'PUT',
        body: next,
      });
      setSettings(data.settings);
      setTheme(data.settings.theme);
    },
    [setTheme]
  );

  const deleteAccount = useCallback(async () => {
    await apiRequest<{ success: boolean }>('/api/auth/account', { method: 'DELETE' });
    setUser(null);
    setSettings(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        settings,
        register,
        login,
        logout,
        requestPasswordReset,
        resetPassword,
        refreshSession,
        updateUserProfile,
        updateUserSettings,
        deleteAccount,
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
