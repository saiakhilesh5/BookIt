import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { router } from 'expo-router';
import { theme, toneColors, type Tone } from '../theme';
import { fmtCompact, fmtDate, fmtDateTime, fmtMoney } from '../utils/format';
import type { Booking, BookingStatus, EventStatus, EventSummary, Tier } from '../api/types';
import { Icon } from './Icon';
import { RemoteImage } from './RemoteImage';
import { Badge, ProgressBar, Text } from './ui';

export const STATUS_TONE: Record<EventStatus | BookingStatus, Tone> = {
  published: 'green',
  pending: 'amber',
  draft: 'neutral',
  rejected: 'rose',
  cancelled: 'neutral',
  held: 'amber',
  confirmed: 'green',
  expired: 'neutral',
  refunded: 'rose',
};

export const lowestPrice = (tiers: Tier[]) => Math.min(...tiers.map((t) => t.price));
export const ticketsLeft = (tiers: Tier[]) => tiers.reduce((sum, t) => sum + t.available, 0);
export const isSoldOut = (tiers: Tier[]) => tiers.every((t) => t.available <= 0);

export const priceLabel = (tiers: Tier[] = []) => {
  if (!tiers.length) return 'TBA';
  const min = lowestPrice(tiers);
  const max = Math.max(...tiers.map((t) => t.price));
  return min === max ? fmtMoney(min) : `from ${fmtMoney(min)}`;
};

interface EventCardProps {
  event: EventSummary;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
}

export function EventCard({ event, style, onPress }: EventCardProps) {
  return (
    <Pressable
      onPress={onPress ?? (() => router.push(`/event/${event.id}`))}
      style={({ pressed }) => [styles.eventCard, pressed && { opacity: 0.85 }, style]}
    >
      <RemoteImage uri={event.images[0]} height={84} wrapperStyle={styles.eventThumb} style={styles.eventThumb} />
      <View style={styles.eventBody}>
        <Text size={15} weight="semibold" numberOfLines={2}>
          {event.title}
        </Text>
        <View style={styles.metaRow}>
          <Icon name="calendar" size={13} color={theme.muted} />
          <Text size={12.5} tone="muted" numberOfLines={1}>
            {fmtDateTime(event.startsAt)}
          </Text>
        </View>
        <View style={styles.metaRow}>
          <Icon name="map-pin" size={13} color={theme.muted} />
          <Text size={12.5} tone="muted" numberOfLines={1} style={{ flex: 1 }}>
            {event.location.venue}, {event.location.city}
          </Text>
          <Text size={13} weight="semibold" tone={isSoldOut(event.tiers) ? 'rose' : 'brandLight'}>
            {isSoldOut(event.tiers) ? 'Sold out' : priceLabel(event.tiers)}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

export function FeaturedCard({ event }: { event: EventSummary }) {
  return (
    <Pressable onPress={() => router.push(`/event/${event.id}`)} style={({ pressed }) => [styles.featured, pressed && { opacity: 0.88 }]}>
      <RemoteImage uri={event.images[0]} height={120} style={styles.featuredImage} />
      <View style={{ padding: 12 }}>
        <Text size={15} weight="semibold" numberOfLines={1}>
          {event.title}
        </Text>
        <Text size={12.5} tone="muted" numberOfLines={1} style={{ marginTop: 4 }}>
          {fmtDate(event.startsAt)} · {event.location.city}
        </Text>
        <View style={[styles.metaRow, { marginTop: 8 }]}>
          <Badge tone={isSoldOut(event.tiers) ? 'rose' : 'brand'}>{isSoldOut(event.tiers) ? 'Sold out' : priceLabel(event.tiers)}</Badge>
        </View>
      </View>
    </Pressable>
  );
}

export function TierRow({ tier, selected, onSelect, quantity }: { tier: Tier; selected: boolean; onSelect: () => void; quantity?: number }) {
  const soldOut = tier.available <= 0;
  const tooFew = quantity ? tier.available < quantity : false;
  const disabled = soldOut || tooFew;
  const pct = tier.capacity ? (tier.sold + tier.held) / tier.capacity : 0;

  return (
    <Pressable
      onPress={onSelect}
      disabled={disabled}
      accessibilityRole="radio"
      accessibilityState={{ selected, disabled }}
      style={({ pressed }) => [
        styles.tier,
        selected && styles.tierSelected,
        disabled && { opacity: 0.6 },
        pressed && { opacity: 0.85 },
      ]}
    >
      <View style={styles.radio}>{selected && <View style={styles.radioDot} />}</View>
      <View style={{ flex: 1 }}>
        <View style={[{ flexDirection: 'row', justifyContent: 'space-between' }]}>
          <Text size={15} weight="semibold">
            {tier.name}
          </Text>
          <Text size={15} weight="bold">
            {fmtMoney(tier.price)}
          </Text>
        </View>
        <ProgressBar value={pct} color={soldOut ? theme.rose : theme.brand} />
        <Text size={12} tone={soldOut || tooFew ? 'rose' : 'muted'} style={{ marginTop: 6 }}>
          {soldOut
            ? `Sold out${tier.waitlistCount ? ` · ${fmtCompact(tier.waitlistCount)} waiting` : ''}`
            : `${tier.available} of ${tier.capacity} left${tooFew ? ` — only ${tier.available} left for ${quantity}` : ''}`}
        </Text>
      </View>
    </Pressable>
  );
}

export function BookingCard({ booking }: { booking: Booking }) {
  const event = typeof booking.event === 'string' ? null : booking.event;
  return (
    <Pressable onPress={() => router.push(`/checkout/${booking.id}`)} style={({ pressed }) => [styles.booking, pressed && { opacity: 0.85 }]}>
      {event?.images?.[0] ? <RemoteImage uri={event.images[0]} height={76} wrapperStyle={styles.bookingThumb} style={styles.bookingThumb} /> : null}
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <Badge tone={STATUS_TONE[booking.status]}>{booking.status}</Badge>
          {booking.source === 'waitlist' && <Badge tone="sky">waitlist</Badge>}
        </View>
        <Text size={15} weight="semibold" numberOfLines={1} style={{ marginTop: 7 }}>
          {event?.title ?? 'Event'}
        </Text>
        <Text size={12.5} tone="muted" numberOfLines={1}>
          {event ? fmtDateTime(event.startsAt) : ''} · {booking.tierName} × {booking.quantity}
        </Text>
        <View style={[{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }]}>
          <Text size={14} weight="bold">
            {fmtMoney(booking.totalAmount)}
          </Text>
          <Text size={12} tone="faint">
            Booked {fmtDate(booking.createdAt)}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

export function StatusDot({ tone }: { tone: Tone }) {
  return <View style={[styles.dot, { backgroundColor: toneColors[tone].fg }]} />;
}

const styles = StyleSheet.create({
  eventCard: { flexDirection: 'row', backgroundColor: theme.surface, borderRadius: theme.radiusLg, borderWidth: 1, borderColor: theme.border, overflow: 'hidden' },
  eventThumb: { width: 92 },
  eventBody: { flex: 1, paddingVertical: 12, paddingRight: 14, gap: 5 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  featured: { width: 230, backgroundColor: theme.surface, borderRadius: theme.radiusLg, borderWidth: 1, borderColor: theme.border, overflow: 'hidden' },
  featuredImage: { width: '100%' },
  tier: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 14,
    borderRadius: theme.radius,
    borderWidth: 1,
    borderColor: theme.border,
    backgroundColor: theme.surface2,
  },
  tierSelected: { borderColor: theme.brand, backgroundColor: 'rgba(139, 92, 246, 0.1)' },
  radio: { width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: theme.borderStrong, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  radioDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: theme.brandLight },
  booking: { flexDirection: 'row', gap: 14, backgroundColor: theme.surface, borderRadius: theme.radiusLg, borderWidth: 1, borderColor: theme.border, padding: 12, overflow: 'hidden' },
  bookingThumb: { width: 76, borderRadius: theme.radius },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
