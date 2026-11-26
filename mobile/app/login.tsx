import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useAuth } from '../src/auth/AuthContext';
import { errorMessage } from '../src/api/client';
import { theme } from '../src/theme';
import { Icon } from '../src/components/Icon';
import { Button, Field, Screen, Text } from '../src/components/ui';

export default function LoginScreen() {
  const { redirect } = useLocalSearchParams<{ redirect?: string }>();
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (busy) return;
    if (!email.trim() || !password) return setError('Enter your email and password');
    setError('');
    setBusy(true);
    try {
      await signIn('login', { email: email.trim(), password });
      router.replace(redirect || '/');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen keyboard contentStyle={{ paddingTop: 24 }}>
      <View style={{ alignItems: 'center', marginTop: 8 }}>
        <View style={styles.mark}>
          <Icon name="zap" size={26} color="#fff" />
        </View>
        <Text size={26} weight="bold" style={{ marginTop: 16 }}>
          Welcome back
        </Text>
        <Text size={14.5} tone="muted" style={{ marginTop: 6, textAlign: 'center', lineHeight: 21 }}>
          Sign in to book seats and manage your tickets.
        </Text>
      </View>

      <Field
        label="Email"
        value={email}
        onChangeText={setEmail}
        placeholder="you@example.com"
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        style={{ marginTop: 28 }}
      />
      <Field
        label="Password"
        value={password}
        onChangeText={setPassword}
        placeholder="••••••••"
        secureTextEntry
        onSubmitEditing={submit}
        returnKeyType="go"
        style={{ marginTop: 14 }}
      />

      {error ? (
        <Text size={13.5} tone="rose" style={{ marginTop: 14 }}>
          {error}
        </Text>
      ) : null}

      <Button label="Sign in" size="lg" loading={busy} onPress={submit} style={{ marginTop: 20 }} />

      <Pressable
        onPress={() => router.push({ pathname: '/register', params: redirect ? { redirect } : {} })}
        style={styles.switch}
      >
        <Text size={14.5} tone="muted">
          New to BookIt?{' '}
        </Text>
        <Text size={14.5} weight="semibold" tone="brandLight">
          Create an account
        </Text>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  mark: { width: 56, height: 56, borderRadius: 18, backgroundColor: theme.brand, alignItems: 'center', justifyContent: 'center' },
  switch: { flexDirection: 'row', justifyContent: 'center', marginTop: 22, paddingVertical: 6 },
});
