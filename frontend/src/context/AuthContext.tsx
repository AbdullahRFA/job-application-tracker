'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  api,
  clearStoredTokens,
  getStoredRefreshToken,
  getStoredToken,
  setStoredRefreshToken,
  setStoredToken,
} from '@/lib/api';
import { getCached, invalidateCache, setCached } from '@/lib/cache';
import { User } from '@/types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  sessionIdleTimeoutMinutes: number;
  idleNotice: string | null;
  clearIdleNotice: () => void;
  login: (email: string, password: string) => Promise<User>;
  loginWithGoogle: (credential: string) => Promise<User>;
  logout: (reason?: string) => Promise<void>;
  refreshUser: () => Promise<void>;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [sessionIdleTimeoutMinutes, setSessionIdleTimeoutMinutes] = useState(480);
  const [idleNotice, setIdleNotice] = useState<string | null>(null);
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const router = useRouter();
  const clearIdleNotice = useCallback(() => setIdleNotice(null), []);

  const refreshUser = useCallback(async () => {
    const hasToken = Boolean(getStoredToken() || getStoredRefreshToken());
    if (!hasToken) {
      setUser(null);
      invalidateCache();
      setLoading(false);
      return;
    }

    try {
      const res = await api.get('/auth/me');
      const fetchedUser = res.data.data.user as User;
      setUser(fetchedUser);
      setCached('auth_user', fetchedUser);
      if (typeof res.data.data.sessionIdleTimeoutMinutes === 'number') {
        setSessionIdleTimeoutMinutes(res.data.data.sessionIdleTimeoutMinutes);
      }
    } catch {
      setUser(null);
      clearStoredTokens();
      invalidateCache();
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const cachedUser = getCached<User>('auth_user');
    if (cachedUser) {
      setUser(cachedUser);
      setLoading(false);
    }
    refreshUser();
  }, [refreshUser]);

  const logout = useCallback(
    async (reason?: string) => {
      try {
        await api.post('/auth/logout');
      } catch {
        // Ignore network errors during logout
      } finally {
        clearStoredTokens();
        invalidateCache();
        setUser(null);
        if (reason) {
          setIdleNotice(reason);
        }
        router.push('/login');
      }
    },
    [router]
  );

  // FR-AUTH-08: Idle session timeout (default 8h, configurable by Super Admin)
  useEffect(() => {
    if (!user) {
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      return;
    }

    const timeoutMs = sessionIdleTimeoutMinutes * 60 * 1000;
    const resetTimer = () => {
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      idleTimerRef.current = setTimeout(() => {
        logout(`You were logged out after ${sessionIdleTimeoutMinutes} minutes of inactivity.`);
      }, timeoutMs);
    };

    const events: (keyof WindowEventMap)[] = ['mousedown', 'keydown', 'scroll', 'touchstart'];
    events.forEach((ev) => window.addEventListener(ev, resetTimer, { passive: true }));
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        resetTimer();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    resetTimer();

    return () => {
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [user, sessionIdleTimeoutMinutes, logout]);

  const login = async (email: string, password: string): Promise<User> => {
    setIdleNotice(null);
    invalidateCache();
    const res = await api.post('/auth/login', { email, password });
    const {
      accessToken,
      refreshToken,
      user: loggedInUser,
      sessionIdleTimeoutMinutes: timeout,
    } = res.data.data;
    if (accessToken) {
      setStoredToken(accessToken);
    }
    if (refreshToken) {
      setStoredRefreshToken(refreshToken);
    }
    if (typeof timeout === 'number') {
      setSessionIdleTimeoutMinutes(timeout);
    }
    setUser(loggedInUser);
    setCached('auth_user', loggedInUser);
    return loggedInUser;
  };

  const loginWithGoogle = useCallback(async (credential: string): Promise<User> => {
    setIdleNotice(null);
    invalidateCache();
    const res = await api.post('/auth/google', { credential });
    const {
      accessToken,
      refreshToken,
      user: loggedInUser,
      sessionIdleTimeoutMinutes: timeout,
    } = res.data.data;
    if (accessToken) setStoredToken(accessToken);
    if (refreshToken) setStoredRefreshToken(refreshToken);
    if (typeof timeout === 'number') setSessionIdleTimeoutMinutes(timeout);
    setUser(loggedInUser);
    setCached('auth_user', loggedInUser);
    return loggedInUser;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        sessionIdleTimeoutMinutes,
        idleNotice,
        clearIdleNotice,
        login,
        loginWithGoogle,
        logout,
        refreshUser,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
