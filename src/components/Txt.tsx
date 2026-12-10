import { StyleSheet, Text, type TextProps } from 'react-native';
import { colors, font, type } from '@/lib/theme';

type Variant = 'hero' | 'title' | 'heading' | 'body' | 'small' | 'number';

/** Bütün mətn bir ailədən — Bricolage Grotesque. Variant ölçünü və çəkini təyin edir. */
export function Txt({ variant = 'body', style, ...props }: TextProps & { variant?: Variant }) {
  return <Text {...props} style={[s.base, s[variant], style]} />;
}

const s = StyleSheet.create({
  base: { color: colors.paper, fontFamily: font.regular },
  hero: { fontFamily: font.heavy, fontSize: type.hero, lineHeight: type.hero * 1.02, letterSpacing: -1.5 },
  title: { fontFamily: font.heavy, fontSize: type.xxl, lineHeight: type.xxl * 1.1, letterSpacing: -0.8 },
  heading: { fontFamily: font.semibold, fontSize: type.lg, lineHeight: type.lg * 1.25 },
  body: { fontSize: type.md, lineHeight: type.md * 1.45 },
  small: { fontSize: type.sm, lineHeight: type.sm * 1.4, color: colors.lilac },
  number: { fontFamily: font.heavy, fontSize: type.lg, letterSpacing: -0.4 },
});
