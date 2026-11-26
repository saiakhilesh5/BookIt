import { router } from 'expo-router';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { refreshSession, request, setUnauthorizedHandler } from '../api/client';
import { clearTokens, setTokens } from './tokenStore';
import type { AuthResponse, User } from '../api/types';

type Status = 'loading' | 'authed' | 'guest';

interface AuthContextValue {
  user: User | null;
  status: Status;
  signIn: (mode: 'login' | 'register', credentials: Record<string, unknown>) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<Status>('loading');
  const qc = useQueryClient();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const session = await refreshSession().catch(() => null);
      if (cancelled) return;
      if (session) {
        setUser(session.user);
        setStatus('authed');
      } else {
        await clearTokens();
        setStatus('guest');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null);
      setStatus('guest');
      qc.clear();
    });
    return () => setUnauthorizedHandler(null);
  }, [qc]);

  const signIn = useCallback(
    async (mode: 'login' | 'register', credentials: Record<string, unknown>) => {
      const session = await request<AuthResponse>(`/auth/${mode}`, {
        method: 'POST',
        body: { ...credentials, client: 'mobile' },
        auth: false,
      });
      await setTokens(session.accessToken, session.refreshToken);
      qc.clear();
      setUser(session.user);
      setStatus('authed');
    },
    [qc],
  );

  const signOut = useCallback(async () => {
    try {
      await request('/auth/logout', { method: 'POST' });
    } catch {
      // The local session is cleared regardless of whether the server was reachable.
    }
    await clearTokens();
    qc.clear();
    setUser(null);
    setStatus('guest');
    router.replace('/');
  }, [qc]);

  const value = useMemo(
    () => ({ user, status, signIn, signOut }),
    [user, status, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
