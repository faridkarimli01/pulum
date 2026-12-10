import { router } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useGame } from '@/lib/game/GameProvider';
import { ENDING_IDS, SCENES } from '@/lib/game/story';
import { colors, radius, serif } from '@/lib/theme';

export default function TitleScreen() {
  const { ready, game, endings, start } = useGame();
  const canContinue = !!game && !SCENES[game.sceneId].ending;

  if (!ready) {
    return (
      <View style={[s.root, { justifyContent: 'center' }]}>
        <ActivityIndicator color={colors.flame} size="large" />
      </View>
    );
  }

  return (
    <SafeAreaView style={s.root}>
      <View style={s.skyline}>
        <Text style={s.flames}>🔥🔥🔥</Text>
        <Text style={s.skylineSub}>Alov Qüllələri · Qız Qalası · Xəzər</Text>
      </View>

      <View style={s.center}>
        <Text style={s.kicker}>Bakı hekayəsi</Text>
        <Text style={s.title}>Qız Qalasının Açarı</Text>
        <Text style={s.tagline}>
          Nənənin məktubu, üç gizli işarə və gün batana qədər bir şəhər. Seçimlərin hekayəni dəyişir.
        </Text>
      </View>

      <View style={s.actions}>
        {canContinue && (
          <Pressable style={({ pressed }) => [s.btn, s.primary, pressed && s.pressed]} onPress={() => router.push('/play')}>
            <Text style={s.primaryText}>Davam et · {SCENES[game!.sceneId].place}</Text>
          </Pressable>
        )}
        <Pressable
          style={({ pressed }) => [s.btn, canContinue ? s.secondary : s.primary, pressed && s.pressed]}
          onPress={() => {
            start();
            router.push('/play');
          }}
        >
          <Text style={canContinue ? s.secondaryText : s.primaryText}>Yeni oyun</Text>
        </Pressable>
        <Text style={s.endings}>
          Açılmış sonluqlar: {endings.length} / {ENDING_IDS.length}
        </Text>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg, padding: 24 },
  skyline: { alignItems: 'center', marginTop: 32 },
  flames: { fontSize: 44, letterSpacing: 6 },
  skylineSub: { color: colors.muted, marginTop: 8, fontSize: 13, letterSpacing: 1 },
  center: { flex: 1, justifyContent: 'center' },
  kicker: { color: colors.flame, textTransform: 'uppercase', letterSpacing: 3, fontWeight: '700', fontSize: 13 },
  title: { ...serif, color: colors.text, fontSize: 38, fontWeight: '700', marginTop: 8, lineHeight: 44 },
  tagline: { color: colors.muted, fontSize: 16, lineHeight: 24, marginTop: 16 },
  actions: { gap: 12, marginBottom: 12 },
  btn: { paddingVertical: 16, borderRadius: radius.md, alignItems: 'center' },
  primary: { backgroundColor: colors.flame },
  primaryText: { color: colors.bgDeep, fontWeight: '800', fontSize: 16 },
  secondary: { borderWidth: 1, borderColor: colors.cardBorder },
  secondaryText: { color: colors.text, fontWeight: '700', fontSize: 16 },
  pressed: { opacity: 0.8 },
  endings: { color: colors.muted, textAlign: 'center', marginTop: 8, fontSize: 13 },
});
