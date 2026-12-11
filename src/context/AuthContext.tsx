import React, { createContext, useCallback, useContext, useState } from 'react';
import { signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase';
import { AuthUser } from '../types/market';
import { useTheme } from './ThemeContext';
import { useTimezone } from './TimezoneContext';

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isLoading: boolean;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (name: string, email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  setUser: React.Dispatch<React.SetStateAction<AuthUser | null>>;
  apiFetch: <T = unknown>(url: string, options?: RequestInit) => Promise<T>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // Tokens live strictly in React memory (never persisted in localStorage)
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { setTheme } = useTheme();
  const { setTimezonePreference } = useTimezone();

  const apiFetch = useCallback(
    async <T = unknown,>(url: string, options: RequestInit = {}): Promise<T> => {
      const headers = new Headers(options.headers || {});
      if (!headers.has('Content-Type') && options.body) {
        headers.set('Content-Type', 'application/json');
      }
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      const res = await fetch(url, { ...options, headers });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error((json as { error?: string }).error || `Request failed (${res.status})`);
      }
      return json as T;
    },
    [token]
  );

  const loginWithEmail = useCallback(
    async (email: string, password: string) => {
      setIsLoading(true);
      try {
        const res = await fetch('/api/v1/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Sign in failed');
        setToken(data.token);
        setUser(data.user);
        if (data.user?.themePreference === 'dark' || data.user?.themePreference === 'light') {
          setTheme(data.user.themePreference);
        }
        if (data.user?.timezonePreference === 'Asia/Kathmandu' || data.user?.timezonePreference === 'LOCAL') {
          setTimezonePreference(data.user.timezonePreference);
        }
      } finally {
        setIsLoading(false);
      }
    },
    [setTheme, setTimezonePreference]
  );

  const registerWithEmail = useCallback(
    async (name: string, email: string, password: string) => {
      setIsLoading(true);
      try {
        const res = await fetch('/api/v1/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, password }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Registration failed');
        setToken(data.token);
        setUser(data.user);
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const loginWithGoogle = useCallback(async () => {
    setIsLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleAuthProvider);
      const idToken = await cred.user.getIdToken();
      const res = await fetch('/api/v1/auth/firebase-sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Google authentication sync failed');
      setToken(idToken);
      setUser(data.user);
      if (data.user?.themePreference === 'dark' || data.user?.themePreference === 'light') {
        setTheme(data.user.themePreference);
      }
      if (data.user?.timezonePreference === 'Asia/Kathmandu' || data.user?.timezonePreference === 'LOCAL') {
        setTimezonePreference(data.user.timezonePreference);
      }
    } finally {
      setIsLoading(false);
    }
  }, [setTheme, setTimezonePreference]);

  const logout = useCallback(async () => {
    setToken(null);
    setUser(null);
    try {
      await signOut(auth);
    } catch {
      // Ignore if not signed in via Firebase
    }
  }, []);

  const refreshUser = useCallback(async () => {
    if (!token) return;
    const data = await apiFetch<{ user: AuthUser }>('/api/v1/auth/me');
    setUser(data.user);
  }, [apiFetch, token]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        loginWithEmail,
        registerWithEmail,
        loginWithGoogle,
        logout,
        refreshUser,
        setUser,
        apiFetch,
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
