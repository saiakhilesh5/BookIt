import { Redirect, Stack } from 'expo-router';
import { useAuth } from '../../src/auth/AuthContext';
import { useRequireAuth } from '../../src/auth/useRequireAuth';
import { theme } from '../../src/theme';
import { Screen, Spinner } from '../../src/components/ui';

export default function OrganizerLayout() {
  const status = useRequireAuth('/organizer');
  const { user } = useAuth();

  if (status === 'loading') {
    return (
      <Screen scroll={false}>
        <Spinner />
      </Screen>
    );
  }
  if (status === 'guest') return null;
  if (user?.role === 'user') return <Redirect href="/account" />;

  return (
    <Stack
      screenOptions={{
        headerShown: true,
        headerStyle: { backgroundColor: theme.surface },
        headerTintColor: theme.text,
        headerShadowVisible: false,
        headerTitleStyle: { fontWeight: '600' },
        contentStyle: { backgroundColor: theme.bg },
      }}
    >
      <Stack.Screen name="index" options={{ title: 'Organizer' }} />
      <Stack.Screen name="event-form" options={{ title: 'Event' }} />
      <Stack.Screen name="stats/[id]" options={{ title: 'Stats' }} />
      <Stack.Screen name="promos" options={{ title: 'Promo codes' }} />
    </Stack>
  );
}
