import { Redirect, router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { visibleChoices, MAX_ENERJI } from '@/lib/game/engine';
import { useGame } from '@/lib/game/GameProvider';
import { CLUES, ITEMS, SCENES } from '@/lib/game/story';
import { colors, radius, serif } from '@/lib/theme';

export default function PlayScreen() {
  const { game, choose, start } = useGame();
  if (!game) return <Redirect href="/" />;
  const scene = SCENES[game.sceneId];
  const { pul, enerji, etibar } = game.stats;
  const endTone = scene.ending?.kind === 'true' ? colors.gold : scene.ending?.kind === 'good' ? colors.sea : colors.carpet;

  return (
    <SafeAreaView style={s.root} edges={['top', 'bottom']}>
      <View style={s.topBar}>
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <Text style={s.topLink}>☰ Menyu</Text>
        </Pressable>
        <View style={s.stats}>
          <Text style={s.stat}>💰 {pul} ₼</Text>
          <Text style={[s.stat, enerji <= 2 && { color: colors.carpet }]}>⚡ {enerji}/{MAX_ENERJI}</Text>
          <Text style={s.stat}>🤝 {etibar}</Text>
        </View>
        <Pressable onPress={() => router.push('/journal')} hitSlop={10}>
          <Text style={s.topLink}>📜</Text>
        </Pressable>
      </View>

      <View style={s.clues}>
        {CLUES.map((id) => {
          const has = game.items.includes(id);
          return (
            <View key={id} style={[s.clue, has && s.clueOn]}>
              <Text style={{ fontSize: 18, opacity: has ? 1 : 0.25 }}>{ITEMS[id].emoji}</Text>
            </View>
          );
        })}
      </View>

      <ScrollView key={game.sceneId} contentContainerStyle={s.body}>
        <Text style={s.place}>
          {scene.emoji}  {scene.place}
        </Text>
        <Text style={s.title}>{scene.title}</Text>
        {scene.ending && (
          <View style={[s.endBadge, { borderColor: endTone }]}>
            <Text style={[s.endBadgeText, { color: endTone }]}>SON · {scene.ending.title}</Text>
          </View>
        )}
        <Text style={s.text}>{scene.text}</Text>

        <View style={s.choices}>
          {scene.ending ? (
            <>
              <ChoiceButton label="Yenidən başla" onPress={start} primary />
              <ChoiceButton label="Baş menyu" onPress={() => router.replace('/')} />
            </>
          ) : (
            visibleChoices(game).map(({ choice, locked }, i) => (
              <ChoiceButton key={i} label={choice.label} locked={locked} onPress={() => choose(choice)} />
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function ChoiceButton({ label, onPress, locked, primary }: { label: string; onPress: () => void; locked?: string | null; primary?: boolean }) {
  return (
    <Pressable
      disabled={!!locked}
      onPress={onPress}
      style={({ pressed }) => [s.choice, primary && s.choicePrimary, locked && s.choiceLocked, pressed && { opacity: 0.75 }]}
    >
      <Text style={[s.choiceText, primary && { color: colors.bgDeep }, locked && { color: colors.locked }]}>
        {locked ? '🔒 ' : '› '}
        {label}
      </Text>
      {locked && <Text style={s.lockReason}>{locked}</Text>}
    </Pressable>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 12, backgroundColor: colors.bgDeep },
  topLink: { color: colors.gold, fontWeight: '700', fontSize: 15 },
  stats: { flexDirection: 'row', gap: 14 },
  stat: { color: colors.text, fontWeight: '700', fontSize: 14 },
  clues: { flexDirection: 'row', justifyContent: 'center', gap: 10, paddingVertical: 10, backgroundColor: colors.bgDeep, borderBottomWidth: 1, borderBottomColor: colors.cardBorder },
  clue: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: colors.cardBorder, alignItems: 'center', justifyContent: 'center' },
  clueOn: { borderColor: colors.gold, backgroundColor: colors.flameSoft },
  body: { padding: 22, paddingBottom: 40 },
  place: { color: colors.flame, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase', fontSize: 12 },
  title: { ...serif, color: colors.text, fontSize: 28, fontWeight: '700', marginTop: 6, marginBottom: 14 },
  endBadge: { alignSelf: 'flex-start', borderWidth: 1, borderRadius: radius.sm, paddingHorizontal: 10, paddingVertical: 4, marginBottom: 14 },
  endBadgeText: { fontWeight: '800', fontSize: 12, letterSpacing: 1 },
  text: { ...serif, color: colors.text, fontSize: 17, lineHeight: 27 },
  choices: { marginTop: 28, gap: 10 },
  choice: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.cardBorder, borderRadius: radius.md, padding: 16 },
  choicePrimary: { backgroundColor: colors.flame, borderColor: colors.flame },
  choiceLocked: { backgroundColor: 'transparent' },
  choiceText: { color: colors.text, fontSize: 16, fontWeight: '600' },
  lockReason: { color: colors.locked, fontSize: 12, marginTop: 4 },
});
