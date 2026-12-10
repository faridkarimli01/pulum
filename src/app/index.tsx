import { router } from 'expo-router';
import { ActivityIndicator, Image, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Tile } from '@/components/Tile';
import { Txt } from '@/components/Txt';
import { money, stage } from '@/lib/game/engine';
import { useGame } from '@/lib/game/GameProvider';
import { colors, font, type } from '@/lib/theme';

export default function TitleScreen() {
  const { ready, game, best, start } = useGame();
  const insets = useSafeAreaInsets();
  const canContinue = !!game && !game.ending;

  if (!ready) {
    return (
      <View style={[s.root, { justifyContent: 'center' }]}>
        <ActivityIndicator color={colors.gold} size="large" />
      </View>
    );
  }

  return (
    <SafeAreaView style={s.root} edges={['top', 'left', 'right']}>
      <View style={s.top}>
        <Image source={require('../../assets/icon.png')} style={s.logo} accessibilityIgnoresInvertColors />
        <Txt style={s.wordmark} accessibilityRole="header">
          Token{'\n'}Tycoon
        </Txt>
        <Txt variant="body" style={s.pitch}>
          Bakıda iki nəfərlik startapı $1 milyardlıq AI şirkətinə çevir. Hər ay bir qərar: kimi işə götürəcəksən, nəyə pul
          xərcləyəcəksən, nə vaxt investor axtaracaqsan.
        </Txt>
      </View>

      <View style={[s.bottom, { paddingBottom: Math.max(insets.bottom, 16) + 24 }]}>
        {best > 0 && <Txt variant="small">Rekordun: təsisçi kimi {money(best)} qazandın</Txt>}
        <Tile
          tone="gold"
          label="Yeni şirkət qur"
          onPress={() => {
            start();
            router.push('/play');
          }}
        >
          <Txt style={s.goldLabel}>Yeni şirkət qur</Txt>
        </Tile>
        {canContinue && (
          <Tile label="Davam et" onPress={() => router.push('/play')}>
            <Txt style={s.tileLabel}>Davam et</Txt>
            <Txt variant="small">
              Ay {game!.month}, {stage(game!)} mərhələsi
            </Txt>
          </Tile>
        )}
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.ground, paddingHorizontal: 24 },
  top: { flex: 1, justifyContent: 'center', maxWidth: 520 },
  logo: { width: 76, height: 76, borderRadius: 20, marginBottom: 28 },
  wordmark: { fontFamily: font.heavy, fontSize: 68, lineHeight: 64, letterSpacing: -3, color: colors.gold },
  pitch: { color: colors.lilac, marginTop: 20, maxWidth: 360 },
  bottom: { gap: 12, maxWidth: 520 },
  goldLabel: { fontFamily: font.heavy, fontSize: type.lg, color: colors.goldInk, textAlign: 'center' },
  tileLabel: { fontFamily: font.semibold, fontSize: type.md },
});
