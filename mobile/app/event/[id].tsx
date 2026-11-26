import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../src/auth/AuthContext';
import { errorMessage } from '../../src/api/client';
import { useCreateBooking, useEvent, useJoinWaitlist, useMyWaitlist } from '../../src/api/hooks';
import { subscribeToEvent, type AvailabilityPayload } from '../../src/api/socket';
import { theme } from '../../src/theme';
import { fmtCompact, fmtDateTime, fmtMoney } from '../../src/utils/format';
import type { EventDetail } from '../../src/api/types';
import { Icon, type IconName } from '../../src/components/Icon';
import { RemoteImage } from '../../src/components/RemoteImage';
import { TierRow, isSoldOut, priceLabel } from '../../src/components/cards';
import { Badge, Button, Card, ErrorState, Spinner, Stepper, Text, useToast } from '../../src/components/ui';

export default function EventDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const { status } = useAuth();
  const toast = useToast();
  const query = useEvent(id);
  const createBooking = useCreateBooking();
  const joinWaitlist = useJoinWaitlist();
  const waitlist = useMyWaitlist(status === 'authed');
  const [tierId, setTierId] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [busy, setBusy] = useState(false);

  const event = query.data;
  const eventId = event?.id;

  // Seat counts arrive over the socket and replace the cached tier numbers in place.
  useEffect(() => {
    if (!eventId) return;
    return subscribeToEvent(eventId, (payload: AvailabilityPayload) => {
      qc.setQueryData<EventDetail>(['event', eventId], (prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          tiers: prev.tiers.map((tier) => {
            const live = payload.tiers.find((p) => p.id === tier.id);
            return live ? { ...tier, ...live } : tier;
          }),
        };
      });
    });
  }, [eventId, qc]);

  const selectedTier = event?.tiers.find((t) => t.id === tierId) ?? event?.tiers.find((t) => t.available > 0) ?? event?.tiers[0] ?? null;
  const selectedTierId = selectedTier?.id ?? null;
  const waitlistTierIds = new Set((waitlist.data ?? []).map((entry) => entry.tierId));

  const book = async () => {
    if (!selectedTier || !id) return;
    setBusy(true);
    try {
      const booking = await createBooking.mutateAsync({ eventId: id, tierId: selectedTier.id, quantity });
      router.push(`/checkout/${booking.id}`);
    } catch (err) {
      toast.show(errorMessage(err), 'rose');
      query.refetch();
    } finally {
      setBusy(false);
    }
  };

  const join = async (targetTierId: string) => {
    if (!id) return;
    setBusy(true);
    try {
      const result = await joinWaitlist.mutateAsync({ eventId: id, tierId: targetTierId, quantity: 1 });
      toast.show(`You're #${result.position} on the waitlist`, 'green');
    } catch (err) {
      toast.show(errorMessage(err), 'rose');
      query.refetch();
    } finally {
      setBusy(false);
    }
  };

  const canBook = Boolean(selectedTier && selectedTier.available > 0 && selectedTier.available >= quantity);

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 110 }} showsVerticalScrollIndicator={false}>
        {query.isPending ? (
          <Spinner />
        ) : query.isError ? (
          <View style={{ paddingTop: 80 }}>
            <ErrorState message={errorMessage(query.error, "Couldn't load this event.")} onRetry={() => query.refetch()} />
          </View>
        ) : event ? (
          <>
            <View>
              <RemoteImage uri={event.images[0]} height={250} style={styles.hero} />
              <View style={styles.heroShade} pointerEvents="none" />
            </View>

            <View style={{ paddingHorizontal: 16, marginTop: -32 }}>
              <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                <Badge tone="brand">{event.category}</Badge>
                {event.status !== 'published' && <Badge tone="amber">{event.status}</Badge>}
                {event.isOwner && <Badge tone="sky">your event</Badge>}
              </View>
              <Text size={24} weight="bold" style={{ marginTop: 12, lineHeight: 32 }}>
                {event.title}
              </Text>
              <View style={{ gap: 10, marginTop: 16 }}>
                <InfoRow icon="calendar" text={fmtDateTime(event.startsAt)} />
                <InfoRow icon="clock" text={`Ends ${fmtDateTime(event.endsAt)}`} />
                <InfoRow icon="map-pin" text={`${event.location.venue}, ${event.location.city}`} />
                <InfoRow icon="user" text={`Hosted by ${event.organizer?.name ?? 'BookIt'}`} />
                <InfoRow icon="eye" text={`${fmtCompact(event.views)} views`} />
              </View>

              {event.rejectionReason && (
                <Card style={[styles.notice, { borderColor: 'rgba(251, 113, 133, 0.4)' }]}>
                  <Text size={13} tone="rose">
                    Rejected: {event.rejectionReason}
                  </Text>
                </Card>
              )}

              <Text size={16} weight="semibold" style={{ marginTop: 24 }}>
                About this event
              </Text>
              <Text size={15} tone="text2" style={{ marginTop: 8, lineHeight: 24 }}>
                {event.description}
              </Text>

              <Text size={16} weight="semibold" style={{ marginTop: 28, marginBottom: 12 }}>
                Tickets
              </Text>
              <View style={{ gap: 10 }}>
                {event.tiers.map((tier) => (
                  <View key={tier.id}>
                    <TierRow tier={tier} selected={selectedTierId === tier.id} onSelect={() => setTierId(tier.id)} quantity={quantity} />
                    {tier.available <= 0 && (
                      <View style={styles.waitlistRow}>
                        {waitlistTierIds.has(tier.id) ? (
                          <Text size={13} tone="sky">
                            You&apos;re on this waitlist
                          </Text>
                        ) : (
                          <Button
                            label={busy ? 'Joining…' : 'Join waitlist'}
                            size="sm"
                            variant="outline"
                            icon="clock"
                            disabled={busy || status !== 'authed'}
                            onPress={
                              status === 'guest'
                                ? () => router.push({ pathname: '/login', params: { redirect: `/event/${id}` } })
                                : () => join(tier.id)
                            }
                          />
                        )}
                      </View>
                    )}
                    {event.isOwner && (
                      <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                        <Button label="Edit" size="sm" variant="secondary" icon="edit" onPress={() => router.push(`/organizer/event-form?id=${event.id}`)} />
                        <Button label="Stats" size="sm" variant="ghost" icon="bar-chart" onPress={() => router.push(`/organizer/stats/${event.id}`)} />
                      </View>
                    )}
                  </View>
                ))}
              </View>

              {isSoldOut(event.tiers) && (
                <Text size={13} tone="muted" style={{ marginTop: 12, lineHeight: 20 }}>
                  Every tier is sold out — join a waitlist and seats will be held for you as soon as one frees up.{' '}
                </Text>
              )}
            </View>
          </>
        ) : null}
      </ScrollView>

      {event && (
        <>
          <Pressable
            onPress={() => router.back()}
            style={({ pressed }) => [styles.back, { top: insets.top + 8 }, pressed && { opacity: 0.7 }]}
            accessibilityRole="button"
            accessibilityLabel="Back"
          >
            <Icon name="arrow-left" size={20} color={theme.text} />
          </Pressable>

          <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
            <View style={{ flex: 1 }}>
              <Text size={12} tone="muted" numberOfLines={1}>
                {selectedTier ? `${quantity} × ${selectedTier.name}` : 'Select a ticket'}
              </Text>
              <Text size={20} weight="bold">
                {selectedTier ? fmtMoney(selectedTier.price * quantity) : priceLabel(event.tiers)}
              </Text>
            </View>
            {canBook ? (
              <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
                <Stepper value={quantity} min={1} max={Math.min(10, selectedTier!.available)} onChange={setQuantity} />
                <Button
                  label={status === 'guest' ? 'Sign in to book' : 'Book now'}
                  loading={busy || createBooking.isPending}
                  disabled={busy}
                  onPress={
                    status === 'guest' ? () => router.push({ pathname: '/login', params: { redirect: `/event/${id}` } }) : book
                  }
                />
              </View>
            ) : (
              <Button label={selectedTier ? 'Not enough seats' : 'Sold out'} disabled />
            )}
          </View>
        </>
      )}
    </View>
  );
}

function InfoRow({ icon, text }: { icon: IconName; text: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Icon name={icon} size={17} color={theme.brandLight} />
      <Text size={14.5} tone="text2" style={{ flex: 1 }}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { width: '100%' },
  heroShade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 80, backgroundColor: theme.bg },
  back: {
    position: 'absolute',
    left: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(18, 18, 31, 0.88)',
    borderWidth: 1,
    borderColor: theme.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notice: { marginTop: 16, padding: 12 },
  waitlistRow: { marginTop: 8, marginLeft: 4 },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: theme.surface,
    borderTopWidth: 1,
    borderTopColor: theme.border,
  },
});
