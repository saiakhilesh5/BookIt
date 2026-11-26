import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useAuth } from '../src/auth/AuthContext';
import { errorMessage } from '../src/api/client';
import { theme, toneColors } from '../src/theme';
import type { Role } from '../src/api/types';
import { Icon } from '../src/components/Icon';
import { Button, Field, Screen, Text } from '../src/components/ui';

const RULES: { label: string; test: (value: string) => boolean }[] = [
  { label: 'At least 8 characters', test: (v) => v.length >= 8 },
  { label: 'Contains a letter', test: (v) => /[a-zA-Z]/.test(v) },
  { label: 'Contains a number', test: (v) => /[0-9]/.test(v) },
];

export default function RegisterScreen() {
  const { redirect } = useLocalSearchParams<{ redirect?: string }>();
  const { signIn } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [role, setRole] = useState<Role>('user');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (busy) return;
    if (name.trim().length < 2) return setError('Enter your full name');
    if (!email.trim()) return setError('Enter your email');
    if (!RULES.every((rule) => rule.test(password))) return setError('Choose a stronger password');
    if (password !== confirm) return setError('Passwords do not match');
    setError('');
    setBusy(true);
    try {
      await signIn('register', { name: name.trim(), email: email.trim(), password, role });
      router.replace(redirect || '/');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen keyboard contentStyle={{ paddingTop: 24 }}>
      <View style={{ alignItems: 'center', marginTop: 4 }}>
        <Text size={26} weight="bold">
          Create account
        </Text>
        <Text size={14.5} tone="muted" style={{ marginTop: 6, textAlign: 'center', lineHeight: 21 }}>
          Join BookIt to reserve seats, carry tickets and track waitlists.
        </Text>
      </View>

      <Field
        label="Full name"
        value={name}
        onChangeText={setName}
        placeholder="Alex Doe"
        autoCapitalize="words"
        style={{ marginTop: 26 }}
      />
      <Field
        label="Email"
        value={email}
        onChangeText={setEmail}
        placeholder="you@example.com"
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        style={{ marginTop: 14 }}
      />
      <Field
        label="Password"
        value={password}
        onChangeText={setPassword}
        placeholder="Minimum 8 characters"
        secureTextEntry
        style={{ marginTop: 14 }}
      />
      <View style={{ marginTop: 10, gap: 5 }}>
        {RULES.map((rule) => {
          const ok = rule.test(password);
          return (
            <View key={rule.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
              <Icon name={ok ? 'check-circle' : 'x-circle'} size={14} color={ok ? theme.green : theme.faint} />
              <Text size={12.5} tone={ok ? 'muted' : 'faint'}>
                {rule.label}
              </Text>
            </View>
          );
        })}
      </View>
      <Field
        label="Confirm password"
        value={confirm}
        onChangeText={setConfirm}
        placeholder="Repeat your password"
        secureTextEntry
        onSubmitEditing={submit}
        returnKeyType="go"
        style={{ marginTop: 14, marginBottom: 18 }}
      />

      <Text size={13} weight="medium" tone="text2" style={{ marginBottom: 8 }}>
        I want to
      </Text>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {(
          [
            { value: 'user', label: 'Attend events', hint: 'Book and manage tickets' },
            { value: 'organizer', label: 'Host events', hint: 'Create and track events' },
          ] as const
        ).map((option) => {
          const active = role === option.value;
          const colors = toneColors[active ? 'brand' : 'neutral'];
          return (
            <Pressable
              key={option.value}
              onPress={() => setRole(option.value)}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
              style={({ pressed }) => [styles.role, { borderColor: active ? theme.brand : theme.border }, pressed && { opacity: 0.85 }]}
            >
              <Icon name={option.value === 'user' ? 'ticket' : 'briefcase'} size={20} color={colors.fg} />
              <Text size={14.5} weight="semibold" style={{ marginTop: 8 }}>
                {option.label}
              </Text>
              <Text size={12} tone="faint" style={{ marginTop: 2 }}>
                {option.hint}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {error ? (
        <Text size={13.5} tone="rose" style={{ marginTop: 14 }}>
          {error}
        </Text>
      ) : null}

      <Button label="Create account" size="lg" loading={busy} onPress={submit} style={{ marginTop: 20 }} />

      <Pressable
        onPress={() => router.push({ pathname: '/login', params: redirect ? { redirect } : {} })}
        style={styles.switch}
      >
        <Text size={14.5} tone="muted">
          Already have an account?{' '}
        </Text>
        <Text size={14.5} weight="semibold" tone="brandLight">
          Sign in
        </Text>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  role: { flex: 1, padding: 14, borderRadius: theme.radiusLg, borderWidth: 1.5, backgroundColor: theme.surface },
  switch: { flexDirection: 'row', justifyContent: 'center', marginTop: 22, paddingVertical: 6 },
});
