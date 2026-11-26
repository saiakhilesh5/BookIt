import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRequireAuth } from '../../src/auth/useRequireAuth';
import { ApiError, errorMessage } from '../../src/api/client';
import { useCreatePromo, useMyEvents, usePromos } from '../../src/api/hooks';
import { theme } from '../../src/theme';
import { fmtCompact, fmtDate, fmtMoney } from '../../src/utils/format';
import type { Promo } from '../../src/api/types';
import { Icon } from '../../src/components/Icon';
import { Badge, Button, Card, ChoiceSheet, DateField, ErrorState, Field, Screen, Segmented, Spinner, Text, useToast } from '../../src/components/ui';

export default function PromosScreen() {
  const status = useRequireAuth('/organizer');
  const { show } = useToast();
  const promos = usePromos(status === 'authed');
  const events = useMyEvents(status === 'authed');
  const create = useCreatePromo();
  const [creating, setCreating] = useState(false);
  const [code, setCode] = useState('');
  const [type, setType] = useState<'percent' | 'flat'>('percent');
  const [value, setValue] = useState('10');
  const [maxUses, setMaxUses] = useState('');
  const [expiresAt, setExpiresAt] = useState<Date | null>(null);
  const [eventId, setEventId] = useState<string | null>(null);
  const [eventPicker, setEventPicker] = useState(false);
  const [error, setError] = useState('');
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const submit = async () => {
    const amount = Number(value);
    if (!/^[A-Z0-9_-]{3,24}$/.test(code.trim().toUpperCase())) return setError('Code must be 3–24 letters, digits, - or _');
    if (Number.isNaN(amount) || amount < 0 || (type === 'percent' && amount > 100)) return setError('Enter a valid discount value');
    if (maxUses && (!/^\d+$/.test(maxUses) || Number(maxUses) < 1)) return setError('Max uses must be a whole number of 1 or more');
    setError('');
    try {
      await create.mutateAsync({
        code: code.trim().toUpperCase(),
        type,
        value: amount,
        maxUses: maxUses ? Number(maxUses) : null,
        expiresAt: expiresAt ? expiresAt.toISOString() : null,
        event: eventId,
      });
      show('Promo code created', 'green');
      setCreating(false);
      setCode('');
      setValue('10');
      setMaxUses('');
      setExpiresAt(null);
      setEventId(null);
    } catch (err) {
      setError(
        err instanceof ApiError && Array.isArray(err.details) && err.details[0]?.message
          ? String(err.details[0].message)
          : errorMessage(err),
      );
    }
  };

  return (
    <Screen contentStyle={{ paddingTop: 16 }}>
      {status === 'loading' || promos.isPending ? (
        <Spinner />
      ) : promos.isError ? (
        <ErrorState message={errorMessage(promos.error, "Couldn't load promo codes.")} onRetry={() => promos.refetch()} />
      ) : (
        <View style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text size={13} tone="muted" style={{ flex: 1, lineHeight: 19 }}>
              Codes customers enter at checkout. Leave the event blank to use one across every event.
            </Text>
          </View>
          <Button label="Create promo code" icon="plus" onPress={() => setCreating((v) => !v)} />

          {creating && (
            <Card>
              <Field
                label="Code"
                value={code}
                onChangeText={(text) => setCode(text.toUpperCase())}
                placeholder="LAUNCH20"
                autoCapitalize="characters"
                autoCorrect={false}
              />
              <Text size={13} weight="medium" tone="text2" style={{ marginTop: 14, marginBottom: 8 }}>
                Discount type
              </Text>
              <Segmented
                options={[
                  { value: 'percent', label: 'Percent' },
                  { value: 'flat', label: 'Fixed amount' },
                ]}
                value={type}
                onChange={setType}
              />
              <Field
                label={type === 'percent' ? 'Percent off' : 'Amount off (USD)'}
                value={value}
                onChangeText={setValue}
                placeholder="10"
                keyboardType="decimal-pad"
                style={{ marginTop: 12 }}
              />
              <Field
                label="Max uses (optional)"
                value={maxUses}
                onChangeText={setMaxUses}
                placeholder="Unlimited"
                keyboardType="number-pad"
                style={{ marginTop: 12 }}
              />
              <DateField label="Expires (optional)" value={expiresAt} mode="date" onChange={setExpiresAt} />

              <Text size={13} weight="medium" tone="text2" style={{ marginTop: 14, marginBottom: 7 }}>
                Applies to
              </Text>
              <Pressable onPress={() => setEventPicker(true)} style={styles.picker}>
                <Text size={15} tone={eventId ? 'text' : 'faint'} style={{ flex: 1 }} numberOfLines={1}>
                  {events.data?.find((e) => e.id === eventId)?.title ?? 'All events'}
                </Text>
                <Icon name="chevron-down" size={18} color={theme.muted} />
              </Pressable>

              {error ? (
                <Text size={13} tone="rose" style={{ marginTop: 12 }}>
                  {error}
                </Text>
              ) : null}
              <Button label="Create" loading={create.isPending} onPress={submit} style={{ marginTop: 16 }} />
            </Card>
          )}

          {(promos.data ?? []).length === 0 && !creating ? (
            <Text tone="muted" style={{ textAlign: 'center', marginTop: 20 }}>
              No promo codes yet.
            </Text>
          ) : (
            (promos.data ?? []).map((promo) => (
              <PromoRow
                key={promo.id}
                promo={promo}
                eventTitle={events.data?.find((e) => e.id === promo.event)?.title}
                now={now}
              />
            ))
          )}
        </View>
      )}

      <ChoiceSheet
        visible={eventPicker}
        title="Applies to"
        options={[
          { value: '__all__', label: 'All events' },
          ...(events.data ?? []).map((event) => ({ value: event.id, label: event.title })),
        ]}
        value={eventId ?? '__all__'}
        onSelect={(value) => setEventId(value === '__all__' ? null : value)}
        onClose={() => setEventPicker(false)}
      />
    </Screen>
  );
}

function PromoRow({ promo, eventTitle, now }: { promo: Promo; eventTitle?: string; now: number }) {
  const expired = promo.expiresAt !== null && new Date(promo.expiresAt).getTime() < now;
  const exhausted = promo.maxUses !== null && promo.usedCount >= promo.maxUses;
  const state = !promo.isActive ? 'disabled' : expired ? 'expired' : exhausted ? 'used up' : 'active';

  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Icon name="tag" size={20} color={state === 'active' ? theme.brandLight : theme.faint} />
        <Text size={16} weight="bold" mono style={{ flex: 1 }}>
          {promo.code}
        </Text>
        <Badge tone={state === 'active' ? 'green' : expired || exhausted ? 'amber' : 'neutral'}>{state}</Badge>
      </View>
      <Text size={14} tone="text2" style={{ marginTop: 8 }}>
        {promo.type === 'percent' ? `${promo.value}% off` : `${fmtMoney(promo.value)} off`} ·{' '}
        {eventTitle ?? 'all events'}
      </Text>
      <Text size={12.5} tone="muted" style={{ marginTop: 4 }}>
        Used {fmtCompact(promo.usedCount)}
        {promo.maxUses !== null ? ` of ${fmtCompact(promo.maxUses)}` : ''} times
        {promo.expiresAt ? ` · expires ${fmtDate(promo.expiresAt)}` : ' · no expiry'}
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  picker: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.surface2,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: theme.radius,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
});
