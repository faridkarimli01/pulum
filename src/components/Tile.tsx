import * as Haptics from 'expo-haptics';
import type { ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, radius } from '@/lib/theme';

export function tap(kind: 'light' | 'success' | 'warning' = 'light') {
  if (Platform.OS === 'web') return;
  if (kind === 'light') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  else Haptics.notificationAsync(kind === 'success' ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning).catch(() => {});
}

/**
 * Fiziki oyun düyməsi: altında qalın tünd kənar var, basanda plitə aşağı "batır".
 * Kilidli halda kənar yox olur və plitə düz görünür — basıla bilməyəcəyi aydın olur.
 */
export function Tile({
  children,
  onPress,
  disabled,
  tone = 'violet',
  style,
  label,
}: {
  children: ReactNode;
  onPress?: () => void;
  disabled?: boolean;
  tone?: 'violet' | 'gold';
  style?: StyleProp<ViewStyle>;
  label?: string;
}) {
  const face = tone === 'gold' ? colors.gold : colors.tile;
  const edge = tone === 'gold' ? colors.goldEdge : colors.tileEdge;
  return (
    <Pressable
      onPress={() => {
        tap();
        onPress?.();
      }}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      accessibilityLabel={label}
      style={style}
    >
      {({ pressed }) => (
        <View style={[s.edge, { backgroundColor: disabled ? 'transparent' : edge }]}>
          <View
            style={[
              s.face,
              { backgroundColor: disabled ? 'transparent' : face, borderColor: disabled ? colors.line : face },
              pressed && !disabled && s.pressed,
            ]}
          >
            {children}
          </View>
        </View>
      )}
    </Pressable>
  );
}

const s = StyleSheet.create({
  edge: { borderRadius: radius.tile, paddingBottom: 4, flex: 1 },
  face: { borderRadius: radius.tile, borderWidth: 1.5, padding: 14, flex: 1, transform: [{ translateY: 0 }] },
  pressed: { transform: [{ translateY: 3 }] },
});
