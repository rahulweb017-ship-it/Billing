import { Ionicons } from '@expo/vector-icons';
import { ReactNode, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import { colors, font, radius, shadow, spacing, statusMeta, StatusKey } from '@/constants/theme';

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function SectionTitle({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <View style={styles.sectionRow}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {action}
    </View>
  );
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  loading,
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'dark' | 'ghost';
  loading?: boolean;
  style?: ViewStyle;
}) {
  const isGhost = variant === 'ghost';
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      disabled={loading}
      style={[
        styles.button,
        variant === 'primary' && { backgroundColor: colors.brand },
        variant === 'dark' && { backgroundColor: colors.ink },
        isGhost && styles.buttonGhost,
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={isGhost ? colors.brand : colors.white} />
      ) : (
        <Text style={[styles.buttonText, isGhost && { color: colors.brand }]}>{label}</Text>
      )}
    </TouchableOpacity>
  );
}

export function Field({
  label,
  error,
  hint,
  style,
  ...props
}: TextInputProps & { label?: string; error?: string; hint?: string }) {
  return (
    <View style={{ gap: 6 }}>
      {label ? <Text style={styles.fieldLabel}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={colors.muted}
        style={[styles.input, error ? styles.inputError : null, style]}
        {...props}
      />
      {error ? (
        <Text style={styles.fieldError}>{error}</Text>
      ) : hint ? (
        <Text style={styles.fieldHint}>{hint}</Text>
      ) : null}
    </View>
  );
}

export function Select({
  label,
  value,
  placeholder = 'Select',
  options,
  onChange,
  error,
}: {
  label?: string;
  value?: string;
  placeholder?: string;
  options: { label: string; value: string }[];
  onChange: (value: string) => void;
  error?: string;
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);
  return (
    <View style={{ gap: 6 }}>
      {label ? <Text style={styles.fieldLabel}>{label}</Text> : null}
      <TouchableOpacity
        activeOpacity={0.7}
        style={[styles.input, styles.selectRow, error ? styles.inputError : null]}
        onPress={() => setOpen(true)}>
        <Text style={[styles.selectText, !selected && { color: colors.muted }]} numberOfLines={1}>
          {selected ? selected.label : placeholder}
        </Text>
        <Ionicons name="chevron-down" size={18} color={colors.muted} />
      </TouchableOpacity>
      {error ? <Text style={styles.fieldError}>{error}</Text> : null}
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.selectBackdrop} onPress={() => setOpen(false)}>
          <Pressable style={styles.selectSheet}>
            <Text style={styles.selectSheetTitle}>{label ?? 'Select'}</Text>
            <ScrollView style={{ maxHeight: 360 }}>
              {options.map((o) => {
                const active = o.value === value;
                return (
                  <TouchableOpacity
                    key={o.value}
                    style={styles.selectOption}
                    onPress={() => {
                      onChange(o.value);
                      setOpen(false);
                    }}>
                    <Text style={[styles.selectOptionText, active && { color: colors.brand, fontWeight: '800' }]}>
                      {o.label}
                    </Text>
                    {active ? <Ionicons name="checkmark" size={18} color={colors.brand} /> : null}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

export function StatusBadge({ status }: { status: StatusKey }) {
  const meta = statusMeta[status];
  return (
    <View style={[styles.badge, { backgroundColor: meta.soft }]}>
      <View style={[styles.dot, { backgroundColor: meta.color }]} />
      <Text style={[styles.badgeText, { color: meta.color }]}>{meta.label}</Text>
    </View>
  );
}

export function EmptyState({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyTitle}>{title}</Text>
      {subtitle ? <Text style={styles.emptySub}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow.card,
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  sectionTitle: { fontSize: font.h3, fontWeight: '700', color: colors.ink },
  button: {
    borderRadius: radius.md,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonGhost: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: colors.brand,
  },
  buttonText: { color: colors.white, fontWeight: '700', fontSize: font.body },
  fieldLabel: { fontSize: font.small, fontWeight: '600', color: colors.inkSoft },
  fieldError: { fontSize: font.tiny, color: colors.danger, fontWeight: '600' },
  fieldHint: { fontSize: font.tiny, color: colors.muted },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: font.body,
    color: colors.ink,
  },
  inputError: { borderColor: colors.danger },
  selectRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  selectText: { fontSize: font.body, color: colors.ink, flex: 1 },
  selectBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.45)',
    justifyContent: 'flex-end',
  },
  selectSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing.lg,
    paddingBottom: spacing.xl,
  },
  selectSheetTitle: { fontSize: font.h3, fontWeight: '800', color: colors.ink, marginBottom: spacing.md },
  selectOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  selectOptionText: { fontSize: font.body, color: colors.ink },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  badgeText: { fontSize: font.tiny, fontWeight: '700' },
  empty: { alignItems: 'center', paddingVertical: spacing.xxl, gap: 4 },
  emptyTitle: { fontSize: font.body, fontWeight: '700', color: colors.inkSoft },
  emptySub: { fontSize: font.small, color: colors.muted, textAlign: 'center' },
});
