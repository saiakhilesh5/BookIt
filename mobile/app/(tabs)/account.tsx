import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../src/auth/AuthContext';
import { theme } from '../../src/theme';
import { fmtDate } from '../../src/utils/format';
import { Icon, type IconName } from '../../src/components/Icon';
import { Avatar, Badge, Button, Card, Divider, Text, useToast } from '../../src/components/ui';
export default function AccountScreen() {
  const insets = useSafeAreaInsets();
  const { user, status, signOut } = useAuth();
  const toast = useToast();

  const links: { icon: IconName; label: string; href: string }[] = [
    { icon: 'ticket', label: 'My bookings', href: '/bookings' },
    { icon: 'clock', label: 'My waitlist', href: '/waitlist' },
    { icon: 'scan', label: 'Verify a ticket', href: '/verify' },
  ];
  const staff = user && (user.role === 'organizer' || user.role === 'admin');
  const staffLinks: { icon: IconName; label: string; href: string }[] = [
    { icon: 'briefcase', label: 'Organizer dashboard', href: '/organizer' },
    ...(user?.role === 'admin' ? [{ icon: 'shield' as IconName, label: 'Admin console', href: '/admin' }] : []),
  ];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.bg }}
      contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 16, paddingBottom: 32 }}
      showsVerticalScrollIndicator={false}
    >
      <Text size={26} weight="bold">
        Account
      </Text>

      {status === 'loading' ? null : status === 'guest' || !user ? (
        <Card style={{ marginTop: 20, alignItems: 'center', paddingVertical: 28 }}>
          <Avatar name="Guest" size={64} />
          <Text size={18} weight="semibold" style={{ marginTop: 14 }}>
            Welcome to BookIt
          </Text>
          <Text size={14} tone="muted" style={{ marginTop: 6, textAlign: 'center', lineHeight: 21 }}>
            Sign in to book seats, keep tickets on your device and join waitlists.
          </Text>
          <Button label="Sign in" icon="log-in" onPress={() => router.push('/login')} style={{ marginTop: 20, alignSelf: 'stretch' }} />
          <Button label="Create an account" variant="secondary" onPress={() => router.push('/register')} style={{ marginTop: 8, alignSelf: 'stretch' }} />
        </Card>
      ) : (
        <>
          <Card style={{ marginTop: 20 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <Avatar name={user.name} size={58} />
              <View style={{ flex: 1 }}>
                <Text size={18} weight="bold">
                  {user.name}
                </Text>
                <Text size={14} tone="muted" numberOfLines={1}>
                  {user.email}
                </Text>
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
                  <Badge tone={user.role === 'admin' ? 'rose' : user.role === 'organizer' ? 'sky' : 'brand'}>
                    {user.role}
                  </Badge>
                </View>
              </View>
            </View>
            <Divider style={{ marginVertical: 14 }} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Icon name="calendar" size={15} color={theme.muted} />
              <Text size={13} tone="muted">
                Member since {fmtDate(user.createdAt)}
              </Text>
            </View>
          </Card>

          <Text size={13} weight="semibold" tone="muted" style={{ marginTop: 24, marginBottom: 8, textTransform: 'uppercase' }}>
            Your activity
          </Text>
          <Card style={{ paddingVertical: 4 }}>
            {links.map((link) => (
              <NavRow key={link.href} icon={link.icon} label={link.label} onPress={() => router.push(link.href)} />
            ))}
          </Card>

          {staff && (
            <>
              <Text size={13} weight="semibold" tone="muted" style={{ marginTop: 24, marginBottom: 8, textTransform: 'uppercase' }}>
                {user.role === 'admin' ? 'Staff tools' : 'Organizer tools'}
              </Text>
              <Card style={{ paddingVertical: 4 }}>
                {staffLinks.map((link) => (
                  <NavRow key={link.href} icon={link.icon} label={link.label} onPress={() => router.push(link.href)} />
                ))}
              </Card>
            </>
          )}

          <Button
            label="Sign out"
            variant="outline"
            icon="log-out"
            onPress={() =>
              signOut().then(() => toast.show('Signed out', 'neutral')).catch(() => toast.show('Signed out', 'neutral'))
            }
            style={{ marginTop: 24 }}
          />
          <Text size={12} tone="faint" style={{ textAlign: 'center', marginTop: 18 }}>
            BookIt v1.0.0 · Mock payments only
          </Text>
        </>
      )}
    </ScrollView>
  );
}

function NavRow({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.navRow, pressed && { backgroundColor: theme.surface2 }]}>
      <Icon name={icon} size={19} color={theme.brandLight} />
      <Text size={15} weight="medium" style={{ flex: 1 }}>
        {label}
      </Text>
      <Icon name="chevron-right" size={17} color={theme.faint} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  navRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, paddingHorizontal: 12, borderRadius: theme.radius },
});
