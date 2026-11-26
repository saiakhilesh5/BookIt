import { Image, Pressable, StyleSheet, View, type ImageStyle, type StyleProp, type ViewStyle } from 'react-native';
import { useMemo, useState } from 'react';
import { theme } from '../theme';
import { Icon } from './Icon';

export function RemoteImage({
  uri,
  style,
  wrapperStyle,
  height,
  onPress,
  icon = 'image',
}: {
  uri?: string | null;
  style?: StyleProp<ImageStyle>;
  wrapperStyle?: StyleProp<ViewStyle>;
  height?: number;
  onPress?: () => void;
  icon?: 'image' | 'ticket';
}) {
  const [failed, setFailed] = useState(false);
  const source = useMemo(() => ({ uri: uri ?? '' }), [uri]);
  const fallback = !uri || failed;

  const content = fallback ? (
    <View style={[styles.fallback, height != null && { height }, wrapperStyle]}>
      <Icon name={icon} size={30} color={theme.borderStrong} />
    </View>
  ) : (
    <Image source={source} style={[{ height }, style]} onError={() => setFailed(true)} />
  );

  if (!onPress) return content;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => (pressed ? { opacity: 0.85 } : null)}>
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fallback: { backgroundColor: theme.surface3, alignItems: 'center', justifyContent: 'center' },
});
