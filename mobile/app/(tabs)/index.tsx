import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../src/auth/AuthContext';
import { useEventMeta, useEvents, useFeatured } from '../../src/api/hooks';
import { theme } from '../../src/theme';
import { fmtCompact } from '../../src/utils/format';
import { Icon } from '../../src/components/Icon';
import { EventCard, FeaturedCard } from '../../src/components/cards';
import { Avatar, ErrorState, SectionTitle, Spinner, Text } from '../../src/components/ui';

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { user, status } = useAuth();
  const meta = useEventMeta();
  const featured = useFeatured();
  const upcoming = useEvents({ sort: 'date_asc', limit: 6 });

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.bg }}
      contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: 32 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <View style={styles.brand}>
          <View style={styles.brandMark}>
            <Icon name="zap" size={20} color="#fff" />
          </View>
          <Text size={20} weight="bold">
            BookIt
          </Text>
        </View>
        {status === 'authed' && user ? (
          <Pressable onPress={() => router.push('/account')} hitSlop={8}>
            <Avatar name={user.name} size={38} />
          </Pressable>
        ) : (
          <Pressable onPress={() => router.push('/login')} style={styles.signIn} hitSlop={8}>
            <Text size={13.5} weight="semibold" tone="brandLight">
              Sign in
            </Text>
          </Pressable>
        )}
      </View>

      <View style={{ paddingHorizontal: 16 }}>
        <Text size={30} weight="bold" style={{ marginTop: 18, lineHeight: 38 }}>
          Find your next{'\n'}
          <Text size={30} weight="bold" tone="brandLight">
            event
          </Text>
        </Text>
        <Text size={15} tone="muted" style={{ marginTop: 8, lineHeight: 22 }}>
          Concerts, meetups, games and more. Reserve seats live and carry your ticket on your phone.
        </Text>

        <Pressable onPress={() => router.push('/explore')} style={styles.searchPill}>
          <Icon name="search" size={18} color={theme.muted} />
          <Text size={15} tone="faint" style={{ flex: 1 }}>
            Search events, cities…
          </Text>
        </Pressable>

        <View style={styles.stats}>
          {[
            { value: meta.data ? fmtCompact(meta.data.totalUpcoming) : '—', label: 'Upcoming' },
            { value: meta.data ? String(meta.data.categories.length) : '—', label: 'Categories' },
            { value: meta.data ? String(meta.data.cities.length) : '—', label: 'Cities' },
          ].map((stat) => (
            <View key={stat.label} style={styles.stat}>
              <Text size={20} weight="bold">
                {stat.value}
              </Text>
              <Text size={12} tone="muted">
                {stat.label}
              </Text>
            </View>
          ))}
        </View>
      </View>

      {featured.data && featured.data.length > 0 && (
        <>
          <SectionTitle title="Featured" action={<SeeAll href="/explore" />} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}>
            {featured.data.map((event) => (
              <FeaturedCard key={event.id} event={event} />
            ))}
          </ScrollView>
        </>
      )}

      {meta.data && meta.data.categories.length > 0 && (
        <>
          <SectionTitle title="Browse by category" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>
            {meta.data.categories.map((category) => (
              <Pressable
                key={category}
                onPress={() => router.push({ pathname: '/explore', params: { category } })}
                style={styles.chip}
              >
                <Text size={13.5} weight="medium" tone="text2">
                  {category}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </>
      )}

      <View style={{ paddingHorizontal: 16 }}>
        <SectionTitle title="Happening soon" action={<SeeAll href="/explore" />} />
        {upcoming.isPending ? (
          <Spinner />
        ) : upcoming.isError ? (
          <ErrorState message="Couldn't load events." onRetry={() => upcoming.refetch()} />
        ) : upcoming.data.items.length === 0 ? (
          <Text tone="muted">No upcoming events yet — check back soon.</Text>
        ) : (
          <View style={{ gap: 12 }}>
            {upcoming.data.items.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

function SeeAll({ href }: { href: string }) {
  return (
    <Pressable onPress={() => router.push(href)} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <Text size={13.5} weight="semibold" tone="brandLight">
        See all
      </Text>
      <Icon name="chevron-right" size={15} color={theme.brandLight} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 8 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandMark: { width: 34, height: 34, borderRadius: 10, backgroundColor: theme.brand, alignItems: 'center', justifyContent: 'center' },
  signIn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: theme.surface3 },
  searchPill: {
    marginTop: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: theme.radius,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  stats: { flexDirection: 'row', marginTop: 22, backgroundColor: theme.surface, borderRadius: theme.radiusLg, borderWidth: 1, borderColor: theme.border, paddingVertical: 14 },
  stat: { flex: 1, alignItems: 'center' },
  chip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.border },
});
