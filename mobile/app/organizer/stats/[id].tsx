import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { useRequireAuth } from '../../../src/auth/useRequireAuth';
import { errorMessage } from '../../../src/api/client';
import { useEvent, useEventStats } from '../../../src/api/hooks';
import { theme } from '../../../src/theme';
import { fmtCompact, fmtDateTime, fmtMoney } from '../../../src/utils/format';
import { Icon } from '../../../src/components/Icon';
import { AreaChart, BarChart } from '../../../src/components/charts';
import { Card, ErrorState, ProgressBar, Screen, Spinner, StatCard, Text } from '../../../src/components/ui';

export default function EventStatsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const status = useRequireAuth('/organizer');
  const event = useEvent(id);
  const stats = useEventStats(id);

  if (status === 'loading' || stats.isPending) {
    return (
      <Screen>
        <Spinner />
      </Screen>
    );
  }
  if (stats.isError) {
    return (
      <Screen>
        <ErrorState message={errorMessage(stats.error, "Couldn't load stats for this event.")} onRetry={() => stats.refetch()} />
      </Screen>
    );
  }

  const data = stats.data!;
  const byDay = data.byDay.slice(-14);
  const peak = Math.max(...byDay.map((d) => d.revenue), 0);
  const fill = data.event.capacity ? (data.totals.confirmed + data.totals.held) / data.event.capacity : 0;

  return (
    <Screen contentStyle={{ paddingTop: 16 }}>
      <Text size={20} weight="bold" numberOfLines={2}>
        {data.event.title}
      </Text>
      <Text size={13} tone="muted" style={{ marginTop: 4 }}>
        {fmtDateTime(data.event.startsAt)} · {data.event.status}
      </Text>

      <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
        <StatCard label="Revenue" value={fmtMoney(data.totals.revenue)} icon="dollar" tone="green" />
        <StatCard label="Tickets sold" value={fmtCompact(data.totals.confirmed)} icon="ticket" />
      </View>
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
        <StatCard label="Seats held" value={fmtCompact(data.totals.held)} icon="timer" tone="amber" hint={`${data.totals.bookings} bookings`} />
        <StatCard
          label="Cancelled / refunded"
          value={fmtCompact(data.totals.cancelled + data.totals.refunded)}
          icon="ban"
          tone="rose"
        />
      </View>

      <Card style={{ marginTop: 12 }}>
        <Text size={15} weight="semibold">
          Capacity filled
        </Text>
        <View style={{ marginTop: 10 }}>
          <ProgressBar value={fill} />
        </View>
        <Text size={13} tone="muted" style={{ marginTop: 8 }}>
          {Math.round(fill * 100)}% of {fmtCompact(data.event.capacity)} seats
        </Text>
      </Card>

      <Card style={{ marginTop: 12 }}>
        <Text size={15} weight="semibold">
          Revenue · last 14 days
        </Text>
        {peak === 0 ? (
          <Text size={13} tone="faint" style={{ marginTop: 12 }}>
            No sales recorded yet.
          </Text>
        ) : (
          <View style={{ marginTop: 12 }}>
            <AreaChart data={byDay.map((d) => d.revenue)} labels={byDay.map((d) => fmtDay(d._id))} />
          </View>
        )}
      </Card>

      <Card style={{ marginTop: 12 }}>
        <Text size={15} weight="semibold">
          Tickets by tier
        </Text>
        <View style={{ marginTop: 16 }}>
          <BarChart
            data={data.byTier.map((tier) => ({ label: tier.tierName, value: tier.tickets }))}
            height={150}
          />
        </View>
      </Card>

      <Text size={16} weight="bold" style={{ marginTop: 20, marginBottom: 10 }}>
        Tiers
      </Text>
      {data.tiers.map((tier) => (
        <Card key={tier.name} style={{ marginBottom: 10 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text size={15} weight="semibold">
              {tier.name}
            </Text>
            <Text size={13} tone="muted">
              {tier.sold} sold · {tier.held} held
            </Text>
          </View>
          <ProgressBar value={tier.capacity ? tier.sold / tier.capacity : 0} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
            <Text size={12.5} tone="faint">
              {tier.available} available of {tier.capacity}
            </Text>
          </View>
        </Card>
      ))}

      {event.data?.views !== undefined && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 }}>
          <Icon name="eye" size={16} color={theme.muted} />
          <Text size={13} tone="muted">
            {fmtCompact(event.data.views)} page views
          </Text>
        </View>
      )}
    </Screen>
  );
}

function fmtDay(value: string) {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : `${date.getMonth() + 1}/${date.getDate()}`;
}
