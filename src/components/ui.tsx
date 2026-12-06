import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps, ReactNode } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { colors, radius } from '@/lib/theme';
import { formatAZN, formatDate, monthLabel } from '@/lib/format';
import { getCategory } from '@/lib/categories';
import type { Transaction } from '@/lib/types';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle | ViewStyle[] }) {
  return <View style={[s.card, style as ViewStyle]}>{children}</View>;
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <View style={s.sectionRow}>
      <Text style={s.sectionTitle}>{children}</Text>
      {right}
    </View>
  );
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  icon,
  loading,
  disabled,
  style,
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
}) {
  const bg =
    variant === 'primary' ? colors.primary : variant === 'danger' ? colors.expense : variant === 'secondary' ? colors.primaryLight : 'transparent';
  const fg = variant === 'primary' || variant === 'danger' ? '#fff' : colors.primary;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [s.btn, { backgroundColor: bg, opacity: disabled ? 0.5 : pressed ? 0.8 : 1 }, style]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {icon && <Ionicons name={icon} size={18} color={fg} />}
          <Text style={[s.btnText, { color: fg }]}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput placeholderTextColor="#94A3B8" {...props} style={[s.input, props.style]} />
    </View>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <View style={s.segment}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable key={o.value} onPress={() => onChange(o.value)} style={[s.segmentItem, active && s.segmentActive]}>
            <Text style={[s.segmentText, active && { color: colors.text, fontWeight: '700' }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function ProgressBar({ value, color }: { value: number; color?: string }) {
  const pct = Math.max(0, Math.min(1, value));
  const c = color ?? (value > 1 ? colors.expense : value > 0.85 ? colors.warning : colors.primary);
  return (
    <View style={s.progressTrack}>
      <View style={[s.progressFill, { width: `${pct * 100}%`, backgroundColor: c }]} />
    </View>
  );
}

export function MonthSwitcher({ month, onChange }: { month: string; onChange: (delta: number) => void }) {
  return (
    <View style={s.monthRow}>
      <Pressable onPress={() => onChange(-1)} hitSlop={10} style={s.monthBtn}>
        <Ionicons name="chevron-back" size={22} color={colors.primary} />
      </Pressable>
      <Text style={s.monthText}>{monthLabel(month)}</Text>
      <Pressable onPress={() => onChange(1)} hitSlop={10} style={s.monthBtn}>
        <Ionicons name="chevron-forward" size={22} color={colors.primary} />
      </Pressable>
    </View>
  );
}

export function CategoryIcon({ category, size = 38 }: { category: string; size?: number }) {
  const c = getCategory(category);
  return (
    <View style={[s.catIcon, { width: size, height: size, borderRadius: size / 2, backgroundColor: c.color + '22' }]}>
      <Ionicons name={c.icon} size={size * 0.5} color={c.color} />
    </View>
  );
}

export function TransactionRow({ tx, onLongPress }: { tx: Transaction; onLongPress?: () => void }) {
  const c = getCategory(tx.category);
  const isIncome = tx.type === 'income';
  return (
    <Pressable onLongPress={onLongPress} delayLongPress={400} style={({ pressed }) => [s.txRow, pressed && { opacity: 0.7 }]}>
      <CategoryIcon category={tx.category} />
      <View style={{ flex: 1, marginLeft: 12 }}>
        <Text style={s.txTitle} numberOfLines={1}>{c.label}</Text>
        <Text style={s.txSub} numberOfLines={1}>
          {formatDate(tx.date)}
          {tx.note ? ` · ${tx.note}` : ''}
        </Text>
      </View>
      <Text style={[s.txAmount, { color: isIncome ? colors.income : colors.text }]}>
        {formatAZN(isIncome ? tx.amount : -tx.amount, true)}
      </Text>
    </Pressable>
  );
}

export function EmptyState({ icon, text }: { icon: IconName; text: string }) {
  return (
    <View style={s.empty}>
      <Ionicons name={icon} size={40} color="#CBD5E1" />
      <Text style={s.emptyText}>{text}</Text>
    </View>
  );
}

export function Banner({ tone, icon, text }: { tone: 'warning' | 'danger' | 'info'; icon: IconName; text: string }) {
  const bg = tone === 'danger' ? colors.dangerBg : tone === 'warning' ? colors.warningBg : colors.primaryLight;
  const fg = tone === 'danger' ? colors.expense : tone === 'warning' ? colors.warning : colors.primary;
  return (
    <View style={[s.banner, { backgroundColor: bg }]}>
      <Ionicons name={icon} size={18} color={fg} />
      <Text style={[s.bannerText, { color: fg }]}>{text}</Text>
    </View>
  );
}

export function ErrorText({ error }: { error: string | null }) {
  if (!error) return null;
  return <Banner tone="danger" icon="alert-circle-outline" text={error} />;
}

export function Loading() {
  return (
    <View style={s.center}>
      <ActivityIndicator size="large" color={colors.primary} />
    </View>
  );
}

/** Platformadan asılı təsdiq dialoqu (web-də window.confirm). */
export function confirmAction(title: string, message: string, onConfirm: () => void, confirmText = 'Sil') {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.confirm(`${title}\n\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Ləğv et', style: 'cancel' },
    { text: confirmText, style: 'destructive', onPress: onConfirm },
  ]);
}

export function notify(title: string, message?: string) {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') window.alert(message ? `${title}\n\n${message}` : title);
    return;
  }
  Alert.alert(title, message);
}

export const ui = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, paddingBottom: 40 },
  row: { flexDirection: 'row', alignItems: 'center' },
  muted: { color: colors.muted, fontSize: 13 },
  big: { fontSize: 28, fontWeight: '800', color: colors.text },
});

const s = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: 16,
    marginBottom: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8, marginBottom: 8 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  btn: {
    height: 48,
    borderRadius: radius.md,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  btnText: { fontSize: 15, fontWeight: '700' },
  label: { fontSize: 13, color: colors.muted, marginBottom: 6, fontWeight: '600' },
  input: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: colors.text,
  },
  segment: { flexDirection: 'row', backgroundColor: '#E2E8F0', borderRadius: radius.md, padding: 3, marginBottom: 14 },
  segmentItem: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: radius.sm },
  segmentActive: { backgroundColor: '#fff' },
  segmentText: { color: colors.muted, fontSize: 14, fontWeight: '600' },
  progressTrack: { height: 8, backgroundColor: '#E2E8F0', borderRadius: 4, overflow: 'hidden' },
  progressFill: { height: 8, borderRadius: 4 },
  monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  monthBtn: { padding: 6 },
  monthText: { fontSize: 17, fontWeight: '700', color: colors.text, minWidth: 150, textAlign: 'center' },
  catIcon: { alignItems: 'center', justifyContent: 'center' },
  txRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  txTitle: { fontSize: 15, fontWeight: '600', color: colors.text },
  txSub: { fontSize: 12, color: colors.muted, marginTop: 2 },
  txAmount: { fontSize: 15, fontWeight: '700' },
  empty: { alignItems: 'center', paddingVertical: 32, gap: 8 },
  emptyText: { color: colors.muted, textAlign: 'center' },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: radius.md, marginBottom: 12 },
  bannerText: { flex: 1, fontSize: 13, fontWeight: '600' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
});
