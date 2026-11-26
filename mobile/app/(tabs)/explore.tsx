import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useEventMeta, useEventsInfinite } from '../../src/api/hooks';
import { errorMessage } from '../../src/api/client';
import { theme } from '../../src/theme';
import { Icon } from '../../src/components/Icon';
import { EventCard } from '../../src/components/cards';
import { Button, ChoiceSheet, ErrorState, Spinner, Text } from '../../src/components/ui';

const SORTS = [
  { value: 'date_asc', label: 'Soonest first' },
  { value: 'date_desc', label: 'Latest first' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
  { value: 'newest', label: 'Newly added' },
  { value: 'popular', label: 'Most viewed' },
];

export default function ExploreScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ category?: string; q?: string }>();
  const meta = useEventMeta();
  const cities = meta.data?.cities ?? [];
  const [q, setQ] = useState(params.q ?? '');
  const [submitted, setSubmitted] = useState(params.q ?? '');
  const [category, setCategory] = useState(params.category ?? '');
  const [city, setCity] = useState('');
  const [sort, setSort] = useState('date_asc');
  const [filtersOpen, setFiltersOpen] = useState(false);

  useFocusEffect(
    useCallback(() => {
      const next = params.category ?? '';
      setCategory((prev) => (prev === next ? prev : next));
    }, [params.category]),
  );

  const query = useEventsInfinite({
    q: submitted || undefined,
    category: category || undefined,
    city: city || undefined,
    sort,
  });
  const items = query.data?.pages.flatMap((page) => page.items) ?? [];
  const total = query.data?.pages[0]?.meta.total ?? 0;
  const hasFilters = Boolean(submitted || category || city || sort !== 'date_asc');

  const clearFilters = () => {
    setQ('');
    setSubmitted('');
    setCategory('');
    setCity('');
    setSort('date_asc');
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insets.top + 8 }}>
      <View style={{ paddingHorizontal: 16 }}>
        <Text size={26} weight="bold">
          Explore events
        </Text>
        <View style={styles.searchRow}>
          <View style={styles.searchBox}>
            <Icon name="search" size={18} color={theme.muted} />
            <TextInput
              value={q}
              onChangeText={setQ}
              placeholder="Search by name"
              placeholderTextColor={theme.faint}
              returnKeyType="search"
              onSubmitEditing={() => setSubmitted(q.trim())}
              style={styles.searchInput}
            />
            {q.length > 0 && (
              <Pressable onPress={() => { setQ(''); setSubmitted(''); }} hitSlop={8} accessibilityLabel="Clear search">
                <Icon name="x" size={16} color={theme.muted} />
              </Pressable>
            )}
          </View>
          <Pressable
            onPress={() => setFiltersOpen(true)}
            style={[styles.filterButton, hasFilters && styles.filterActive]}
            accessibilityLabel="Filters"
          >
            <Icon name="sliders" size={18} color={hasFilters ? theme.brandLight : theme.text2} />
          </Pressable>
        </View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        <Chip label="All" active={!category} onPress={() => setCategory('')} />
        {(meta.data?.categories ?? []).map((c) => (
          <Chip key={c} label={c} active={category === c} onPress={() => setCategory(c)} />
        ))}
      </ScrollView>

      {cities.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.chips, { paddingTop: 0 }]}>
          <Chip label="All cities" active={!city} onPress={() => setCity('')} />
          {cities.map((c) => (
            <Chip key={c} label={c} active={city === c} onPress={() => setCity(c)} />
          ))}
        </ScrollView>
      )}

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 14, paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
      >
        {query.isPending ? (
          <Spinner />
        ) : query.isError ? (
          <ErrorState message={errorMessage(query.error, "Couldn't load events.")} onRetry={() => query.refetch()} />
        ) : items.length === 0 ? (
          <View style={styles.empty}>
            <Icon name="search" size={34} color={theme.brandLight} />
            <Text size={16} weight="semibold" style={{ marginTop: 12 }}>
              No events match
            </Text>
            <Text size={14} tone="muted" style={{ marginTop: 6, textAlign: 'center' }}>
              Try a different category, city or a broader search.
            </Text>
            {hasFilters && <Button label="Clear filters" variant="secondary" size="sm" onPress={clearFilters} style={{ marginTop: 16 }} />}
          </View>
        ) : (
          <>
            <Text size={13} tone="muted" style={{ marginBottom: 12 }}>
              {total} event{total === 1 ? '' : 's'}
              {category ? ` in ${category}` : ''}
              {city ? ` · ${city}` : ''}
            </Text>
            <View style={{ gap: 12 }}>
              {items.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </View>
            {query.hasNextPage ? (
              <Button
                label={query.isFetchingNextPage ? 'Loading…' : 'Load more'}
                variant="secondary"
                loading={query.isFetchingNextPage}
                onPress={() => query.fetchNextPage()}
                style={{ marginTop: 16 }}
              />
            ) : (
              <Text size={12} tone="faint" style={{ textAlign: 'center', marginTop: 18 }}>
                You&apos;ve reached the end
              </Text>
            )}
          </>
        )}
      </ScrollView>

      <ChoiceSheet
        visible={filtersOpen}
        title="Sort by"
        options={SORTS}
        value={sort}
        onSelect={setSort}
        onClose={() => setFiltersOpen(false)}
      />
    </View>
  );
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, active && styles.chipActive]}>
      <Text size={13.5} weight={active ? 'semibold' : 'medium'} style={{ color: active ? '#fff' : theme.text2 }}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  searchRow: { flexDirection: 'row', gap: 10, marginTop: 18 },
  searchBox: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.border, borderRadius: theme.radius, paddingLeft: 14 },
  searchInput: { flex: 1, color: theme.text, fontSize: 15, paddingVertical: 13 },
  filterButton: { width: 48, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.border, borderRadius: theme.radius },
  filterActive: { borderColor: theme.brand, backgroundColor: 'rgba(139, 92, 246, 0.14)' },
  chips: { paddingHorizontal: 16, paddingTop: 14, gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.border },
  chipActive: { backgroundColor: theme.brand, borderColor: theme.brand },
  empty: { alignItems: 'center', paddingVertical: 36 },
});
