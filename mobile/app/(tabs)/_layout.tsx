import type { ColorValue } from 'react-native';
import { Tabs } from 'expo-router';
import { theme } from '../../src/theme';
import { Icon, type IconName } from '../../src/components/Icon';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.brandLight,
        tabBarInactiveTintColor: theme.faint,
        tabBarStyle: { backgroundColor: theme.surface, borderTopColor: theme.border, height: 60, paddingBottom: 6, paddingTop: 6 },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        sceneStyle: { backgroundColor: theme.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: tabIcon('home') }} />
      <Tabs.Screen name="explore" options={{ title: 'Explore', tabBarIcon: tabIcon('search') }} />
      <Tabs.Screen name="bookings" options={{ title: 'Tickets', tabBarIcon: tabIcon('ticket') }} />
      <Tabs.Screen name="account" options={{ title: 'Account', tabBarIcon: tabIcon('user') }} />
    </Tabs>
  );
}

function tabIcon(name: IconName) {
  function TabIcon({ color, focused }: { color: ColorValue; focused: boolean }) {
    return <Icon name={name} size={22} color={color} strokeWidth={focused ? 2.2 : 1.8} />;
  }
  TabIcon.displayName = `TabIcon(${name})`;
  return TabIcon;
}
