import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ApiError } from '../src/api/client';
import { useVerifyTicket } from '../src/api/hooks';
import { theme } from '../src/theme';
import { fmtDateTime } from '../src/utils/format';
import type { VerifyResult } from '../src/api/types';
import { Icon } from '../src/components/Icon';
import { Button, Card, Field, Screen, Text } from '../src/components/ui';

export default function VerifyScreen() {
  const verify = useVerifyTicket();
  const [input, setInput] = useState('');

  const run = (value: string) => {
    const code = value.trim().toUpperCase();
    if (code) verify.mutate(code);
  };

  const result: VerifyResult | undefined = verify.data;
  const error =
    verify.isError && verify.error instanceof ApiError ? verify.error.message : verify.isError ? 'Ticket not found' : '';

  return (
    <Screen keyboard contentStyle={{ paddingTop: 16 }}>
      <Text size={14.5} tone="muted" style={{ lineHeight: 22 }}>
        Type or paste the ticket code (e.g. BI-XXXXXXXX) to check it at the door.
      </Text>

      <View style={{ flexDirection: 'row', gap: 10, marginTop: 20 }}>
        <Field
          value={input}
          onChangeText={(text) => setInput(text.toUpperCase())}
          placeholder="BI-XXXXXXXX"
          autoCapitalize="characters"
          autoCorrect={false}
          returnKeyType="search"
          onSubmitEditing={() => run(input)}
          inputStyle={{ fontFamily: 'monospace', fontSize: 17, letterSpacing: 2 }}
          style={{ flex: 1 }}
        />
        <Button label="Verify" loading={verify.isPending} onPress={() => run(input)} disabled={!input.trim()} />
      </View>

      <Pressable onPress={() => setInput('')} style={{ alignSelf: 'flex-start', marginTop: 10 }} hitSlop={8}>
        <Text size={13} tone="faint">
          Clear
        </Text>
      </Pressable>

      {error ? (
        <View style={[styles.result, { borderColor: 'rgba(244, 63, 94, 0.4)', backgroundColor: 'rgba(244, 63, 94, 0.08)' }]}>
          <Icon name="x-circle" size={34} color={theme.rose} />
          <Text size={19} weight="bold" tone="rose" style={{ marginTop: 10 }}>
            {error}
          </Text>
        </View>
      ) : null}

      {result && (
        <View
          style={[
            styles.result,
            result.valid
              ? { borderColor: 'rgba(52, 211, 153, 0.4)', backgroundColor: 'rgba(52, 211, 153, 0.08)' }
              : { borderColor: 'rgba(251, 191, 36, 0.4)', backgroundColor: 'rgba(251, 191, 36, 0.08)' },
          ]}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <View style={[styles.badgeIcon, { backgroundColor: result.valid ? 'rgba(52, 211, 153, 0.18)' : 'rgba(251, 191, 36, 0.18)' }]}>
              <Icon name={result.valid ? 'check' : 'alert-circle'} size={28} color={result.valid ? theme.green : theme.amber} />
            </View>
            <View style={{ flex: 1 }}>
              <Text size={21} weight="bold" tone={result.valid ? 'green' : 'amber'}>
                {result.valid ? 'Valid ticket' : `Not valid (${result.status})`}
              </Text>
              <Text size={14} tone="muted">
                Holder: {result.holder ?? '—'}
              </Text>
            </View>
          </View>

          <Card style={{ marginTop: 16, backgroundColor: theme.surface2 }}>
            <DetailRow label="Event" value={result.eventTitle ?? '—'} strong />
            <DetailRow label="When" value={fmtDateTime(result.startsAt)} />
            <DetailRow label="Venue" value={result.venue ?? '—'} />
            <DetailRow label="Ticket" value={`${result.tierName} × ${result.quantity}`} />
          </Card>

          <Button label="Check another" variant="ghost" size="sm" onPress={() => { verify.reset(); setInput(''); }} style={{ marginTop: 14 }} />
        </View>
      )}
    </Screen>
  );
}

function DetailRow({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 5 }}>
      <Text size={14} tone="muted">
        {label}
      </Text>
      <Text size={14} weight={strong ? 'semibold' : 'regular'} style={{ flexShrink: 1, marginLeft: 16, textAlign: 'right' }}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  result: { marginTop: 26, padding: 20, borderRadius: theme.radiusLg, borderWidth: 1, alignItems: 'center' },
  badgeIcon: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
});
