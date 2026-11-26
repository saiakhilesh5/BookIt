import DateTimePicker from '@react-native-community/datetimepicker';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal as NativeModal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text as RNText,
  TextInput,
  TextInputProps,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { theme, toneColors, type Tone } from '../theme';
import { Icon, type IconName } from './Icon';

/* ---------------------------------- Text ---------------------------------- */

type Weight = 'regular' | 'medium' | 'semibold' | 'bold';
const WEIGHTS: Record<Weight, TextStyle['fontWeight']> = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
};

type TextProps = Omit<React.ComponentProps<typeof RNText>, 'style'> & {
  size?: number;
  weight?: Weight;
  tone?: keyof typeof theme;
  mono?: boolean;
  style?: StyleProp<TextStyle>;
};

export function Text({ size = 15, weight = 'regular', tone = 'text', mono, style, children, ...rest }: TextProps) {
  return (
    <RNText
      {...rest}
      style={[
        styles.text,
        { fontSize: size, fontWeight: WEIGHTS[weight], color: theme[tone], fontFamily: mono ? 'monospace' : undefined },
        style,
      ]}
    >
      {children}
    </RNText>
  );
}

/* --------------------------------- Button --------------------------------- */

interface ButtonProps {
  label: string;
  onPress?: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'success';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
}

const BUTTON_BG: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary: theme.brand,
  secondary: theme.surface3,
  outline: 'transparent',
  ghost: 'transparent',
  danger: 'rgba(244, 63, 94, 0.16)',
  success: 'rgba(52, 211, 153, 0.16)',
};

const BUTTON_FG: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary: '#ffffff',
  secondary: theme.text,
  outline: theme.text2,
  ghost: theme.text2,
  danger: theme.rose,
  success: theme.green,
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  loading,
  disabled,
  icon,
  style,
}: ButtonProps) {
  const inactive = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy: loading }}
      onPress={onPress}
      disabled={inactive}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: BUTTON_BG[variant] },
        size === 'sm' ? styles.buttonSm : size === 'lg' ? styles.buttonLg : styles.buttonMd,
        variant === 'outline' && styles.buttonOutline,
        (inactive || pressed) && { opacity: inactive ? 0.55 : 0.8 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={BUTTON_FG[variant]} />
      ) : (
        icon && <Icon name={icon} size={size === 'sm' ? 15 : 17} color={BUTTON_FG[variant]} />
      )}
      <Text size={size === 'sm' ? 13 : size === 'lg' ? 16 : 15} weight="semibold" style={{ color: BUTTON_FG[variant], marginLeft: icon ? 7 : 0 }}>
        {label}
      </Text>
    </Pressable>
  );
}

export function IconButton({
  icon,
  onPress,
  size = 40,
  tone,
  label,
}: {
  icon: IconName;
  onPress?: () => void;
  size?: number;
  tone?: string;
  label?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.iconButton,
        { width: size, height: size, borderRadius: size / 2 },
        pressed && { opacity: 0.7 },
      ]}
    >
      <Icon name={icon} size={size * 0.5} color={tone ?? theme.text2} />
    </Pressable>
  );
}

/* --------------------------------- Layout --------------------------------- */

export function Screen({
  children,
  scroll = true,
  contentStyle,
  keyboard = false,
  ...rest
}: {
  children: ReactNode;
  scroll?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  keyboard?: boolean;
} & Omit<React.ComponentProps<typeof SafeAreaView>, 'children' | 'style'>) {
  const body = scroll ? (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[styles.screenContent, contentStyle]}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.screenContent, styles.fill, contentStyle]}>{children}</View>
  );
  return (
    <SafeAreaView style={styles.screen} edges={['bottom', 'left', 'right']} {...rest}>
      {keyboard ? (
        <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          {body}
        </KeyboardAvoidingView>
      ) : (
        body
      )}
    </SafeAreaView>
  );
}

export function Card({ children, style, onPress }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }, style]}>
        {children}
      </Pressable>
    );
  }
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.divider, style]} />;
}

export function Row({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.row, style]}>{children}</View>;
}

/* ---------------------------------- Badge --------------------------------- */

export function Badge({
  children,
  tone = 'neutral',
  style,
}: {
  children: ReactNode;
  tone?: Tone;
  style?: StyleProp<ViewStyle>;
}) {
  const colors = toneColors[tone];
  return (
    <View style={[styles.badge, { backgroundColor: colors.bg }, style]}>
      <Text size={12} weight="medium" style={{ color: colors.fg }}>
        {children}
      </Text>
    </View>
  );
}

/* ---------------------------------- Field --------------------------------- */

interface FieldProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  hint?: string;
  error?: string;
  style?: StyleProp<ViewStyle>;
  inputStyle?: StyleProp<TextStyle>;
}

export function Field({ label, hint, error, style, inputStyle, multiline, ...rest }: FieldProps) {
  return (
    <View style={style}>
      {label && (
        <Text size={13} weight="medium" tone="text2" style={styles.fieldLabel}>
          {label}
        </Text>
      )}
      <TextInput
        placeholderTextColor={theme.faint}
        multiline={multiline}
        textAlignVertical={multiline ? 'top' : 'center'}
        {...rest}
        style={[
          styles.field,
          multiline && { minHeight: 110, paddingTop: 12 },
          error ? styles.fieldError : null,
          inputStyle,
        ]}
      />
      {error ? (
        <Text size={12} tone="rose" style={styles.fieldHint}>
          {error}
        </Text>
      ) : hint ? (
        <Text size={12} tone="faint" style={styles.fieldHint}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

/* ------------------------------- Date field ------------------------------ */

export function DateField({
  label,
  value,
  onChange,
  mode = 'datetime',
  minimumDate,
  error,
}: {
  label: string;
  value: Date | null;
  onChange: (date: Date) => void;
  mode?: 'date' | 'time' | 'datetime';
  minimumDate?: Date;
  error?: string;
}) {
  const [picking, setPicking] = useState<'date' | 'time' | null>(null);

  const open = () => setPicking(mode === 'time' ? 'time' : 'date');

  const handle = (_event: unknown, date?: Date) => {
    setPicking(null);
    if (!date) return;
    if (picking === 'date' && mode === 'datetime') {
      const base = value ?? new Date(date);
      base.setFullYear(date.getFullYear(), date.getMonth(), date.getDate());
      setPicking('time');
      onChange(base);
      return;
    }
    onChange(date);
  };

  return (
    <View>
      <Text size={13} weight="medium" tone="text2" style={styles.fieldLabel}>
        {label}
      </Text>
      <Pressable onPress={open} style={({ pressed }) => [styles.field, styles.dateField, pressed && { opacity: 0.7 }]}>
        <Icon name="calendar" size={17} color={theme.muted} />
        <Text size={15} tone={value ? 'text' : 'faint'}>
          {value ? formatPicker(value, mode) : 'Select date and time'}
        </Text>
      </Pressable>
      {error && (
        <Text size={12} tone="rose" style={styles.fieldHint}>
          {error}
        </Text>
      )}
      {picking && (
        <DateTimePicker
          value={value ?? minimumDate ?? new Date(new Date().getTime() + 86_400_000)}
          mode={picking}
          minimumDate={minimumDate}
          onChange={handle as never}
        />
      )}
    </View>
  );
}

function formatPicker(value: Date, mode: string) {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const h = value.getHours() % 12 || 12;
  const time = `${h}:${String(value.getMinutes()).padStart(2, '0')} ${value.getHours() >= 12 ? 'PM' : 'AM'}`;
  const date = `${months[value.getMonth()]} ${value.getDate()}, ${value.getFullYear()}`;
  if (mode === 'time') return time;
  if (mode === 'date') return date;
  return `${date} · ${time}`;
}

/* --------------------------------- States -------------------------------- */

export function Spinner({ label = 'Loading…' }: { label?: string }) {
  return (
    <View style={styles.state}>
      <ActivityIndicator size="large" color={theme.brand} />
      <Text tone="muted" style={{ marginTop: 12 }}>
        {label}
      </Text>
    </View>
  );
}

export function EmptyState({ icon = 'inbox', title, hint, action }: { icon?: IconName; title: string; hint?: string; action?: ReactNode }) {
  return (
    <View style={styles.state}>
      <View style={styles.stateIcon}>
        <Icon name={icon} size={26} color={theme.brandLight} />
      </View>
      <Text size={16} weight="semibold" style={{ marginTop: 14 }}>
        {title}
      </Text>
      {hint && (
        <Text size={14} tone="muted" style={{ marginTop: 6, textAlign: 'center', lineHeight: 21 }}>
          {hint}
        </Text>
      )}
      {action && <View style={{ marginTop: 18 }}>{action}</View>}
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={styles.state}>
      <View style={[styles.stateIcon, { backgroundColor: 'rgba(251, 113, 133, 0.12)' }]}>
        <Icon name="alert-circle" size={26} color={theme.rose} />
      </View>
      <Text size={16} weight="semibold" style={{ marginTop: 14 }}>
        Something went wrong
      </Text>
      <Text size={14} tone="muted" style={{ marginTop: 6, textAlign: 'center', lineHeight: 21 }}>
        {message}
      </Text>
      {onRetry && (
        <Button label="Try again" variant="secondary" size="sm" icon="refresh" onPress={onRetry} style={{ marginTop: 18 }} />
      )}
    </View>
  );
}

/* --------------------------------- Choice -------------------------------- */

export function ChoiceSheet<T extends string>({
  visible,
  title,
  options,
  value,
  onSelect,
  onClose,
}: {
  visible: boolean;
  title: string;
  options: { value: T; label: string }[];
  value: T | null;
  onSelect: (value: T) => void;
  onClose: () => void;
}) {
  return (
    <Sheet visible={visible} title={title} onClose={onClose}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => {
              onSelect(option.value);
              onClose();
            }}
            style={({ pressed }) => [styles.choice, selected && styles.choiceSelected, pressed && { opacity: 0.8 }]}
          >
            <Text size={15} weight={selected ? 'semibold' : 'regular'} style={{ color: selected ? theme.brandLight : theme.text2 }}>
              {option.label}
            </Text>
            {selected && <Icon name="check" size={18} color={theme.brandLight} />}
          </Pressable>
        );
      })}
    </Sheet>
  );
}

export function Sheet({
  visible,
  title,
  onClose,
  children,
}: {
  visible: boolean;
  title?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <NativeModal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={[styles.sheet, { paddingBottom: 28 }]} onPress={() => {}}>
          {title && (
            <Row style={styles.sheetHeader}>
              <Text size={17} weight="semibold">
                {title}
              </Text>
              <IconButton icon="x" size={34} onPress={onClose} label="Close" />
            </Row>
          )}
          {children}
        </Pressable>
      </Pressable>
    </NativeModal>
  );
}

export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel = 'Confirm',
  danger,
  loading,
  onConfirm,
  onClose,
}: {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <NativeModal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.dialogWrap}>
        <View style={styles.dialog}>
          <Text size={17} weight="semibold">
            {title}
          </Text>
          <Text size={14} tone="muted" style={{ marginTop: 8, lineHeight: 21 }}>
            {message}
          </Text>
          <Row style={{ marginTop: 22, justifyContent: 'flex-end' }}>
            <Button label="Cancel" variant="ghost" size="sm" onPress={onClose} style={{ marginRight: 6 }} />
            <Button
              label={confirmLabel}
              variant={danger ? 'danger' : 'primary'}
              size="sm"
              loading={loading}
              onPress={onConfirm}
            />
          </Row>
        </View>
      </View>
    </NativeModal>
  );
}

/* --------------------------------- Inputs -------------------------------- */

export function Stepper({ value, min = 1, max = 10, onChange }: { value: number; min?: number; max?: number; onChange: (v: number) => void }) {
  return (
    <Row style={styles.stepper}>
      <IconButton
        icon="minus"
        size={34}
        label="Decrease"
        tone={value <= min ? theme.faint : theme.text}
        onPress={() => onChange(Math.max(min, value - 1))}
      />
      <Text size={16} weight="semibold" mono style={{ minWidth: 28, textAlign: 'center' }}>
        {value}
      </Text>
      <IconButton
        icon="plus"
        size={34}
        label="Increase"
        tone={value >= max ? theme.faint : theme.text}
        onPress={() => onChange(Math.min(max, value + 1))}
      />
    </Row>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.segmented}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            style={[styles.segment, active && styles.segmentActive]}
          >
            <Text size={13} weight="semibold" style={{ color: active ? theme.brandLight : theme.muted }}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

/* -------------------------------- Displays ------------------------------- */

export function StatCard({ label, value, hint, icon, tone = 'brand' }: { label: string; value: string; hint?: string; icon: IconName; tone?: Tone }) {
  const colors = toneColors[tone];
  return (
    <View style={styles.stat}>
      <View style={[styles.statIcon, { backgroundColor: colors.bg }]}>
        <Icon name={icon} size={17} color={colors.fg} />
      </View>
      <Text size={18} weight="bold" style={{ marginTop: 10 }}>
        {value}
      </Text>
      <Text size={12} tone="muted" style={{ marginTop: 2 }}>
        {label}
      </Text>
      {hint && (
        <Text size={11} tone="faint" style={{ marginTop: 2 }}>
          {hint}
        </Text>
      )}
    </View>
  );
}

export function Avatar({ name, size = 44 }: { name: string; size?: number }) {
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}>
      <Text size={size * 0.36} weight="bold" style={{ color: theme.brandLight }}>
        {name
          .split(' ')
          .map((p) => p[0])
          .slice(0, 2)
          .join('')
          .toUpperCase() || '?'}
      </Text>
    </View>
  );
}

export function ProgressBar({ value, color = theme.brand }: { value: number; color?: string }) {
  return (
    <View style={styles.progressTrack}>
      <View style={[styles.progressFill, { width: `${Math.round(Math.min(1, Math.max(0, value)) * 100)}%`, backgroundColor: color }]} />
    </View>
  );
}

export function SectionTitle({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <Row style={styles.sectionTitle}>
      <Text size={18} weight="bold" style={{ flex: 1 }}>
        {title}
      </Text>
      {action}
    </Row>
  );
}

/* ---------------------------------- Toast -------------------------------- */

const ToastContext = createContext<{ show: (message: string, tone?: Tone) => void }>({ show: () => {} });

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ id: number; message: string; tone: Tone } | null>(null);

  const show = useCallback((message: string, tone: Tone = 'neutral') => {
    setToast({ id: Date.now(), message, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  const value = useMemo(() => ({ show }), [show]);
  const icon: IconName = toast?.tone === 'green' ? 'check-circle' : toast?.tone === 'rose' ? 'alert-circle' : 'info';

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toast && (
        <View pointerEvents="none" style={styles.toastWrap}>
          <View style={[styles.toast, { borderColor: toneColors[toast.tone].fg }]}>
            <Icon name={icon} size={18} color={toneColors[toast.tone].fg} />
            <Text size={14} weight="medium" style={{ flexShrink: 1 }}>
              {toast.message}
            </Text>
          </View>
        </View>
      )}
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);

/* --------------------------------- Styles -------------------------------- */

const styles = StyleSheet.create({
  fill: { flex: 1 },
  text: { color: theme.text },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius,
  },
  buttonSm: { paddingVertical: 8, paddingHorizontal: 14 },
  buttonMd: { paddingVertical: 13, paddingHorizontal: 18 },
  buttonLg: { paddingVertical: 16, paddingHorizontal: 20 },
  buttonOutline: { borderWidth: 1, borderColor: theme.borderStrong },
  iconButton: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.surface3,
  },
  screen: { flex: 1, backgroundColor: theme.bg },
  screenContent: { padding: 16, paddingBottom: 32 },
  card: {
    backgroundColor: theme.surface,
    borderRadius: theme.radiusLg,
    borderWidth: 1,
    borderColor: theme.border,
    padding: 16,
  },
  divider: { height: 1, backgroundColor: theme.border, marginVertical: 16 },
  row: { flexDirection: 'row', alignItems: 'center' },
  badge: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999, alignSelf: 'flex-start' },
  fieldLabel: { marginBottom: 7 },
  field: {
    backgroundColor: theme.surface2,
    borderWidth: 1,
    borderColor: theme.border,
    borderRadius: theme.radius,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === 'ios' ? 13 : 10,
    color: theme.text,
    fontSize: 15,
  },
  fieldError: { borderColor: 'rgba(244, 63, 94, 0.6)' },
  fieldHint: { marginTop: 6 },
  dateField: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  state: { alignItems: 'center', justifyContent: 'center', paddingVertical: 40, paddingHorizontal: 16 },
  stateIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(139, 92, 246, 0.14)',
  },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: theme.surface, borderTopLeftRadius: 22, borderTopRightRadius: 22, paddingHorizontal: 16, paddingTop: 12 },
  sheetHeader: { justifyContent: 'space-between', marginBottom: 6 },
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 15,
    paddingHorizontal: 14,
    borderRadius: theme.radius,
  },
  choiceSelected: { backgroundColor: 'rgba(139, 92, 246, 0.12)' },
  dialogWrap: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', padding: 28 },
  dialog: { backgroundColor: theme.surface, borderRadius: theme.radiusLg, padding: 20, borderWidth: 1, borderColor: theme.border },
  stepper: { backgroundColor: theme.surface2, borderWidth: 1, borderColor: theme.border, borderRadius: 999, paddingHorizontal: 4, alignSelf: 'flex-start' },
  segmented: { backgroundColor: theme.surface2, borderRadius: theme.radius, padding: 4, gap: 4 },
  segment: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 9 },
  segmentActive: { backgroundColor: theme.brand },
  stat: {
    flex: 1,
    backgroundColor: theme.surface,
    borderRadius: theme.radiusLg,
    borderWidth: 1,
    borderColor: theme.border,
    padding: 14,
  },
  statIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  avatar: { backgroundColor: 'rgba(139, 92, 246, 0.2)', alignItems: 'center', justifyContent: 'center' },
  progressTrack: { height: 6, borderRadius: 3, backgroundColor: theme.surface3, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 3 },
  sectionTitle: { marginTop: 24, marginBottom: 12 },
  toastWrap: { position: 'absolute', left: 16, right: 16, bottom: 90 },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: theme.surface3,
    borderLeftWidth: 3,
    borderRadius: theme.radius,
    paddingHorizontal: 14,
    paddingVertical: 13,
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 10,
  },
});
