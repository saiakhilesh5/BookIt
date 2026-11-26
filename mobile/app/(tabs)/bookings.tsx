import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../src/auth/AuthContext';
import { useMyBookings } from '../../src/api/hooks';
import { errorMessage } from '../../src/api/client';
import { theme } from '../../src/theme';
import { Icon } from '../../src/components/Icon';
import { BookingCard } from '../../src/components/cards';
import { Button, ErrorState, Segmented, Spinner, Text } from '../../src/components/ui';

type Filter = 'upcoming' | 'past' | 'all';

export default function BookingsScreen() {
  const insets = useSafeAreaInsets();
  const { status } = useAuth();
  const bookings = useMyBookings(status === 'authed');
  const [filter, setFilter] = useState<Filter>('upcoming');
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const items = useMemo(() => (bookings.data ?? []).filter((booking) => {
    const startsAt = typeof booking.event === 'string' ? null : new Date(booking.event.startsAt).getTime();
    const isPast = startsAt ? startsAt < now : true;
    if (filter === 'upcoming') return !isPast && (booking.status === 'confirmed' || booking.status === 'held');
    if (filter === 'past') return isPast || booking.status === 'cancelled' || booking.status === 'expired' || booking.status === 'refunded';
    return true;
  }), [bookings.data, filter, now]);

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insets.top + 8 }}>
      <View style={{ paddingHorizontal: 16 }}>
        <Text size={26} weight="bold">
          My tickets
        </Text>
        {status === 'authed' && (
          <View style={{ marginTop: 16 }}>
            <Segmented
              options={[
                { value: 'upcoming', label: 'Upcoming' },
                { value: 'past', label: 'History' },
                { value: 'all', label: 'All' },
              ]}
              value={filter}
              onChange={setFilter}
            />
          </View>
        )}
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={bookings.isRefetching}
            onRefresh={() => {
              bookings.refetch();
            }}
            tintColor={theme.brand}
          />
        }
      >
        {status === 'loading' ? (
          <Spinner />
        ) : status === 'guest' ? (
          <GuestState />
        ) : bookings.isPending ? (
          <Spinner />
        ) : bookings.isError ? (
          <ErrorState message={errorMessage(bookings.error, "Couldn't load your bookings.")} onRetry={() => bookings.refetch()} />
        ) : items.length === 0 ? (
          <View style={styles.empty}>
            <Icon name="ticket" size={36} color={theme.brandLight} />
            <Text size={16} weight="semibold" style={{ marginTop: 12 }}>
              {bookings.data?.length ? 'Nothing here' : 'No tickets yet'}
            </Text>
            <Text size={14} tone="muted" style={{ marginTop: 6, textAlign: 'center', lineHeight: 21 }}>
              {bookings.data?.length
                ? 'You have no bookings in this view.'
                : 'Browse what’s on and reserve your seats — they’ll show up here.'}
            </Text>
            <Button label="Browse events" icon="search" onPress={() => router.push('/explore')} style={{ marginTop: 18 }} />
          </View>
        ) : (
          <View style={{ gap: 12 }}>
            {items.map((booking) => (
              <BookingCard key={booking.id} booking={booking} />
            ))}
          </View>
        )}
        {status === 'authed' && bookings.isSuccess && (
          <Pressable onPress={() => router.push('/waitlist')} style={styles.waitlistLink}>
            <Icon name="clock" size={18} color={theme.brandLight} />
            <Text size={14} weight="medium" tone="brandLight" style={{ flex: 1 }}>
              My waitlist
            </Text>
            <Icon name="chevron-right" size={16} color={theme.muted} />
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
}

function GuestState() {
  return (
    <View style={styles.empty}>
      <View style={styles.guestIcon}>
        <Icon name="ticket" size={34} color={theme.brandLight} />
      </View>
      <Text size={18} weight="semibold" style={{ marginTop: 14 }}>
        Your tickets live here
      </Text>
      <Text size={14} tone="muted" style={{ marginTop: 6, textAlign: 'center', lineHeight: 21 }}>
        Sign in to see upcoming bookings, download tickets and manage waitlists.
      </Text>
      <Button label="Sign in" icon="log-in" onPress={() => router.push({ pathname: '/login', params: { redirect: '/bookings' } })} style={{ marginTop: 20, alignSelf: 'stretch' }} />
      <Button label="Create account" variant="ghost" onPress={() => router.push('/register')} style={{ marginTop: 4, alignSelf: 'stretch' }} />
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { alignItems: 'center', paddingVertical: 40 },
  guestIcon: { width: 68, height: 68, borderRadius: 34, backgroundColor: 'rgba(139, 92, 246, 0.14)', alignItems: 'center', justifyContent: 'center' },
  waitlistLink: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.border, borderRadius: theme.radiusLg, padding: 14 },
});
