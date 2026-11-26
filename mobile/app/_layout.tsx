import { Stack } from 'expo-router';
import type { NativeStackNavigationOptions } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { focusManager, QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { theme } from '../src/theme';
import { ApiError } from '../src/api/client';
import { connectSocket, disconnectSocket, onUserEvent } from '../src/api/socket';
import { AuthProvider, useAuth } from '../src/auth/AuthContext';
import { ToastProvider, useToast } from '../src/components/ui';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15_000,
      retry: (count, error) => count < 1 && error instanceof ApiError && error.status >= 500,
    },
  },
});

function LiveUpdates() {
  const { user, status } = useAuth();
  const qc = useQueryClient();
  const { show } = useToast();
  const userId = user?.id;

  useEffect(() => {
    if (status !== 'authed' || !userId) return;
    connectSocket();
    const offs = [
      onUserEvent('booking:confirmed', (payload: { bookingId: string }) => {
        show('Payment received — your ticket is confirmed', 'green');
        qc.invalidateQueries({ queryKey: ['booking', payload.bookingId] });
        qc.invalidateQueries({ queryKey: ['bookings'] });
        qc.invalidateQueries({ queryKey: ['event'] });
      }),
      onUserEvent('booking:expired', (payload: { bookingId: string }) => {
        show('A seat hold expired before payment', 'rose');
        qc.invalidateQueries({ queryKey: ['booking', payload.bookingId] });
        qc.invalidateQueries({ queryKey: ['bookings'] });
        qc.invalidateQueries({ queryKey: ['event'] });
      }),
      onUserEvent('waitlist:promoted', (payload: { eventTitle: string }) => {
        show(`You're off the waitlist for ${payload.eventTitle}`, 'brand');
        qc.invalidateQueries({ queryKey: ['waitlist'] });
        qc.invalidateQueries({ queryKey: ['bookings'] });
      }),
    ];
    return () => {
      offs.forEach((off) => off());
      disconnectSocket();
    };
  }, [status, userId, qc, show]);

  return null;
}

export default function RootLayout() {
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => focusManager.setFocused(state === 'active'));
    return () => sub.remove();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <ToastProvider>
            <SafeAreaProvider>
              <StatusBar style="light" />
              <LiveUpdates />
              <Stack
                screenOptions={{
                  headerShown: false,
                  contentStyle: { backgroundColor: theme.bg },
                  animation: 'slide_from_right',
                }}
              >
                <Stack.Screen name="(tabs)" />
                <Stack.Screen name="event/[id]" options={{ headerShown: false, animation: 'fade' }} />
                <Stack.Screen name="login" options={header('Sign in')} />
                <Stack.Screen name="register" options={header('Create account')} />
                <Stack.Screen name="checkout/[id]" options={header('Checkout')} />
                <Stack.Screen name="waitlist" options={header('Waitlist')} />
                <Stack.Screen name="verify" options={header('Verify ticket')} />
                <Stack.Screen name="organizer" options={{ headerShown: false }} />
                <Stack.Screen name="admin" options={header('Admin console')} />
                <Stack.Screen name="+not-found" options={header('Not found')} />
              </Stack>
            </SafeAreaProvider>
          </ToastProvider>
        </AuthProvider>
    </QueryClientProvider>
  );
}

function header(title: string): NativeStackNavigationOptions {
  return {
    title,
    headerShown: true,
    headerStyle: { backgroundColor: theme.surface },
    headerTintColor: theme.text,
    headerShadowVisible: false,
    headerTitleStyle: { fontWeight: '600' },
    headerTitleAlign: 'left',
    headerBackButtonDisplayMode: 'minimal',
  };
}
