import { router } from 'expo-router';
import { useEffect } from 'react';
import { useAuth } from './AuthContext';

// Keeps a guest out of a protected screen: redirects to login, preserving the way back.
export function useRequireAuth(redirect: string) {
  const { status } = useAuth();

  useEffect(() => {
    if (status === 'guest') router.replace({ pathname: '/login', params: { redirect } });
  }, [status, redirect]);

  return status;
}
