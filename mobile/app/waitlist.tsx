import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRequireAuth } from '../src/auth/useRequireAuth';
import { errorMessage } from '../src/api/client';
import { useLeaveWaitlist, useMyWaitlist } from '../src/api/hooks';
import { theme } from '../src/theme';
import { fmtDateTime, fmtMoney } from '../src/utils/format';
import type { EventRef } from '../src/api/types';
import { Icon } from '../src/components/Icon';
import { Badge, Button, Card, ConfirmDialog, EmptyState, ErrorState, Screen, Spinner, Text, useToast } from '../src/components/ui';

export default function WaitlistScreen() {
  const status = useRequireAuth('/waitlist');
  const { show } = useToast();
  const query = useMyWaitlist(status === 'authed');
  const leave = useLeaveWaitlist();
  const [leaving, setLeaving] = useState<{ eventId: string; tierId: string; title: string } | null>(null);

  const doLeave = async () => {
    if (!leaving) return;
    try {
      await leave.mutateAsync({ eventId: leaving.eventId, tierId: leaving.tierId });
      show(`Left the waitlist for ${leaving.title}`, 'neutral');
    } catch (err) {
      show(errorMessage(err), 'rose');
    } finally {
      setLeaving(null);
    }
  };

  return (
    <Screen contentStyle={{ paddingTop: 16 }}>
      {status === 'loading' || query.isPending ? (
        <Spinner />
      ) : query.isError ? (
        <ErrorState message={errorMessage(query.error, "Couldn't load your waitlist.")} onRetry={() => query.refetch()} />
      ) : !query.data || query.data.length === 0 ? (
        <EmptyState
          icon="clock"
          title="You&apos;re not on any waitlist"
          hint="When a tier sells out you can join its waitlist — seats are held for you as soon as one frees up."
          action={<Button label="Browse events" icon="search" onPress={() => router.push('/explore')} />}
        />
      ) : (
        <View style={{ gap: 12 }}>
          <Text size={13} tone="muted">
            You&apos;ll get a notification when seats open up. Act fast — promoted holds are time-limited.
          </Text>
          {query.data.map((entry) => {
            const event = entry.event as EventRef | null;
            const tiers = event?.tiers ?? [];
            const tier = tiers.find((t) => t.id === entry.tierId);
            const lowest = tiers.length ? Math.min(...tiers.map((t) => t.price)) : 0;
            return (
              <Card key={entry.id}>
                <View style={{ flexDirection: 'row', gap: 14 }}>
                  <View style={styles.thumb}>
                    <Icon name="clock" size={22} color={theme.brandLight} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text size={15.5} weight="semibold" numberOfLines={2}>
                      {event?.title ?? 'Event'}
                    </Text>
                    <Text size={13} tone="muted" style={{ marginTop: 4 }}>
                      {event ? `${fmtDateTime(event.startsAt)} · ${event.location.city}` : ''}
                    </Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
                      <Badge tone={entry.status === 'waiting' ? 'amber' : 'sky'}>
                        {entry.status === 'waiting' ? 'Waiting' : entry.status}
                      </Badge>
                      <Badge tone="neutral">{tier?.name ?? 'Tier'}</Badge>
                      <Badge tone="neutral">× {entry.quantity}</Badge>
                    </View>
                    <Text size={12.5} tone="faint" style={{ marginTop: 8 }}>
                      Joined {new Date(entry.createdAt).toLocaleDateString()} · from {fmtMoney(tier?.price ?? lowest)}
                    </Text>
                  </View>
                </View>
                {entry.status === 'waiting' && (
                  <Button
                    label="Leave waitlist"
                    variant="outline"
                    size="sm"
                    icon="x"
                    disabled={leave.isPending}
                    onPress={() => setLeaving({ eventId: event?.id ?? '', tierId: entry.tierId, title: event?.title ?? 'this event' })}
                    style={{ marginTop: 12 }}
                  />
                )}
              </Card>
            );
          })}
        </View>
      )}

      <ConfirmDialog
        visible={leaving !== null}
        title="Leave this waitlist?"
        message={`You'll give up your spot for ${leaving?.title ?? 'this event'}.`}
        confirmLabel="Leave"
        danger
        loading={leave.isPending}
        onConfirm={doLeave}
        onClose={() => setLeaving(null)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  thumb: { width: 48, height: 48, borderRadius: theme.radius, backgroundColor: 'rgba(139, 92, 246, 0.14)', alignItems: 'center', justifyContent: 'center' },
});
