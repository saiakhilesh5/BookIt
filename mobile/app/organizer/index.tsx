import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRequireAuth } from '../../src/auth/useRequireAuth';
import { errorMessage } from '../../src/api/client';
import { useCancelEvent, useMyEvents } from '../../src/api/hooks';
import { theme } from '../../src/theme';
import { fmtCompact, fmtDate, fmtMoney } from '../../src/utils/format';
import type { EventSummary } from '../../src/api/types';
import { Icon } from '../../src/components/Icon';
import { STATUS_TONE } from '../../src/components/cards';
import { Badge, Button, Card, ConfirmDialog, ErrorState, ProgressBar, Screen, Spinner, StatCard, Text, useToast } from '../../src/components/ui';

export default function OrganizerDashboard() {
  const status = useRequireAuth('/organizer');
  const { show } = useToast();
  const query = useMyEvents(status === 'authed');
  const cancelEvent = useCancelEvent();
  const [toCancel, setToCancel] = useState<EventSummary | null>(null);

  const events = query.data ?? [];
  const totals = events.reduce(
    (acc, event) => ({
      capacity: acc.capacity + (event.stats?.totalCapacity ?? 0),
      sold: acc.sold + (event.stats?.ticketsSold ?? 0),
      revenue: acc.revenue + (event.stats?.revenue ?? 0),
      holds: acc.holds + (event.stats?.activeHolds ?? 0),
    }),
    { capacity: 0, sold: 0, revenue: 0, holds: 0 },
  );
  const live = events.filter((e) => e.status === 'published');

  const doCancel = async () => {
    if (!toCancel) return;
    try {
      await cancelEvent.mutateAsync(toCancel.id);
      show(`"${toCancel.title}" was cancelled`, 'neutral');
    } catch (err) {
      show(errorMessage(err), 'rose');
    } finally {
      setToCancel(null);
    }
  };

  return (
    <Screen contentStyle={{ paddingTop: 16 }}>
      {status === 'loading' || query.isPending ? (
        <Spinner />
      ) : query.isError ? (
        <ErrorState message={errorMessage(query.error, "Couldn't load your events.")} onRetry={() => query.refetch()} />
      ) : (
        <View style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button label="New event" icon="plus" onPress={() => router.push('/organizer/event-form')} style={{ flex: 1 }} />
            <Button label="Promos" variant="secondary" icon="tag" onPress={() => router.push('/organizer/promos')} style={{ flex: 1 }} />
          </View>

          <View style={{ flexDirection: 'row', gap: 10 }}>
            <StatCard label="Revenue" value={fmtMoney(totals.revenue)} icon="dollar" tone="green" />
            <StatCard label="Tickets sold" value={fmtCompact(totals.sold)} icon="ticket" />
          </View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <StatCard label="Seats listed" value={fmtCompact(totals.capacity)} icon="users" tone="sky" />
            <StatCard label="Active holds" value={fmtCompact(totals.holds)} icon="timer" tone="amber" />
          </View>

          <Text size={17} weight="bold" style={{ marginTop: 12 }}>
            Your events
          </Text>

          {events.length === 0 ? (
            <Card style={{ alignItems: 'center', paddingVertical: 28 }}>
              <Icon name="briefcase" size={34} color={theme.brandLight} />
              <Text size={16} weight="semibold" style={{ marginTop: 12 }}>
                No events yet
              </Text>
              <Text size={14} tone="muted" style={{ marginTop: 6, textAlign: 'center', lineHeight: 21 }}>
                Create your first event and submit it for review.
              </Text>
              <Button label="Create event" icon="plus" size="sm" onPress={() => router.push('/organizer/event-form')} style={{ marginTop: 16 }} />
            </Card>
          ) : (
            events.map((event) => (
              <EventRow key={event.id} event={event} onCancel={() => setToCancel(event)} />
            ))
          )}

          {live.length > 0 && (
            <Card style={{ marginTop: 8 }}>
              <Text size={15} weight="semibold">
                Seats sold · live events
              </Text>
              <Text size={12} tone="muted" style={{ marginTop: 2, marginBottom: 12 }}>
                Fill rate per published event
              </Text>
              {live.map((event) => {
                const stats = event.stats;
                const fill = stats?.totalCapacity ? stats.sold / stats.totalCapacity : 0;
                return (
                  <View key={event.id} style={{ marginBottom: 12 }}>
                    <View style={{ flexDirection: 'row', marginBottom: 6 }}>
                      <Text size={13} tone="text2" numberOfLines={1} style={{ flex: 1 }}>
                        {event.title}
                      </Text>
                      <Text size={13} weight="semibold">
                        {Math.round(fill * 100)}%
                      </Text>
                    </View>
                    <ProgressBar value={fill} />
                  </View>
                );
              })}
            </Card>
          )}
        </View>
      )}

      <ConfirmDialog
        visible={toCancel !== null}
        title="Cancel this event?"
        message={`"${toCancel?.title ?? ''}" will no longer be bookable and attendees will be notified.`}
        confirmLabel="Cancel event"
        danger
        loading={cancelEvent.isPending}
        onConfirm={doCancel}
        onClose={() => setToCancel(null)}
      />
    </Screen>
  );
}

function EventRow({ event, onCancel }: { event: EventSummary; onCancel: () => void }) {
  const stats = event.stats;
  const cancellable = event.status === 'published' || event.status === 'pending';

  return (
    <Card>
      <Pressable onPress={() => router.push(`/event/${event.id}`)}>
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
          <View style={styles.thumb}>
            <Icon name="calendar" size={22} color={theme.brandLight} />
          </View>
          <View style={{ flex: 1 }}>
            <Text size={15.5} weight="semibold" numberOfLines={2}>
              {event.title}
            </Text>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
              <Badge tone={STATUS_TONE[event.status]}>{event.status}</Badge>
              <Text size={12.5} tone="muted">
                {fmtDate(event.startsAt)} · {event.location.city}
              </Text>
            </View>
            <Text size={13} tone="text2" style={{ marginTop: 8 }}>
              {fmtCompact(stats?.ticketsSold ?? 0)} / {fmtCompact(stats?.totalCapacity ?? 0)} tickets · {fmtMoney(stats?.revenue ?? 0)}
            </Text>
          </View>
        </View>
      </Pressable>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
        <Button label="Edit" size="sm" variant="secondary" icon="edit" onPress={() => router.push(`/organizer/event-form?id=${event.id}`)} style={{ flex: 1 }} />
        <Button label="Stats" size="sm" variant="ghost" icon="bar-chart" onPress={() => router.push(`/organizer/stats/${event.id}`)} style={{ flex: 1 }} />
        {cancellable && <Button label="Cancel" size="sm" variant="danger" onPress={onCancel} />}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  thumb: { width: 46, height: 46, borderRadius: theme.radius, backgroundColor: 'rgba(139, 92, 246, 0.14)', alignItems: 'center', justifyContent: 'center' },
});
