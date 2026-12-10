import { router } from 'expo-router';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { money, stage } from '@/lib/game/engine';
import { useGame } from '@/lib/game/GameProvider';
import { colors, radius } from '@/lib/theme';

export default function TitleScreen() {
  const { ready, game, best, start } = useGame();
  const canContinue = !!game && !game.ending;

  if (!ready) {
    return (
      <View style={[s.root, { justifyContent: 'center' }]}>
        <ActivityIndicator color={colors.neon} size="large" />
      </View>
    );
  }

  return (
    <SafeAreaView style={s.root}>
      <View style={s.center}>
        <Image source={require('../../assets/icon.png')} style={s.logo} />
        <Text style={s.title}>Token Tycoon</Text>
        <Text style={s.tagline}>Bakıda kiçik ofisdən milyard dollarlıq AI şirkətinə. GPU al, model öyrət, investor tap — pulun bitməsin.</Text>
      </View>

      <View style={s.actions}>
        {canContinue && (
          <Pressable style={({ pressed }) => [s.btn, s.primary, pressed && s.pressed]} onPress={() => router.push('/play')}>
            <Text style={s.primaryText}>
              Davam et · Ay {game!.month} · {stage(game!)}
            </Text>
          </Pressable>
        )}
        <Pressable
          style={({ pressed }) => [s.btn, canContinue ? s.secondary : s.primary, pressed && s.pressed]}
          onPress={() => {
            start();
            router.push('/play');
          }}
        >
          <Text style={canContinue ? s.secondaryText : s.primaryText}>Yeni startap qur</Text>
        </Pressable>
        <Text style={s.best}>{best > 0 ? `🏆 Ən yaxşı nəticə: ${money(best)}` : 'Hədəf: $1B dəyər və IPO'}</Text>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg, padding: 24 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  logo: { width: 132, height: 132, borderRadius: 30, marginBottom: 24 },
  title: { color: colors.text, fontSize: 40, fontWeight: '800', letterSpacing: -1 },
  tagline: { color: colors.muted, fontSize: 16, lineHeight: 24, marginTop: 12, textAlign: 'center', maxWidth: 340 },
  actions: { gap: 12, marginBottom: 12 },
  btn: { paddingVertical: 16, borderRadius: radius.md, alignItems: 'center' },
  primary: { backgroundColor: colors.neon },
  primaryText: { color: colors.bgDeep, fontWeight: '800', fontSize: 16 },
  secondary: { borderWidth: 1, borderColor: colors.cardBorder },
  secondaryText: { color: colors.text, fontWeight: '700', fontSize: 16 },
  pressed: { opacity: 0.8 },
  best: { color: colors.muted, textAlign: 'center', marginTop: 8, fontSize: 13 },
});
