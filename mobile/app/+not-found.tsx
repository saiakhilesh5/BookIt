import { router } from 'expo-router';
import { StyleSheet } from 'react-native';
import { theme } from '../src/theme';
import { Icon } from '../src/components/Icon';
import { Button, Screen, Text } from '../src/components/ui';

export default function NotFound() {
  return (
    <Screen scroll={false} contentStyle={styles.wrap}>
      <Icon name="map-pin" size={44} color={theme.brand} />
      <Text size={22} weight="bold" style={{ marginTop: 16 }}>
        Page not found
      </Text>
      <Text size={15} tone="muted" style={{ marginTop: 6, textAlign: 'center' }}>
        The screen you&apos;re looking for doesn&apos;t exist or was removed.
      </Text>
      <Button label="Back to Home" onPress={() => router.replace('/')} style={styles.button} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  button: { marginTop: 24, alignSelf: 'stretch' },
});
