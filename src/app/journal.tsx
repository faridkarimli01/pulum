import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useGame } from '@/lib/game/GameProvider';
import { ENDING_IDS, ITEMS, SCENES } from '@/lib/game/story';
import { colors, radius } from '@/lib/theme';

export default function Journal() {
  const { game, endings } = useGame();

  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={s.body}>
      <Text style={s.h}>Əşyalar</Text>
      {game?.items.length ? (
        game.items.map((id) => (
          <View key={id} style={s.card}>
            <Text style={s.cardTitle}>
              {ITEMS[id].emoji}  {ITEMS[id].name}
            </Text>
            <Text style={s.muted}>{ITEMS[id].desc}</Text>
          </View>
        ))
      ) : (
        <Text style={s.muted}>Hələ heç nə tapmamısan.</Text>
      )}

      <Text style={s.h}>Gəzdiyin yerlər</Text>
      <View style={s.chips}>
        {(game?.visited ?? []).map((p) => (
          <Text key={p} style={s.chip}>
            {p}
          </Text>
        ))}
      </View>

      <Text style={s.h}>Sonluqlar</Text>
      {ENDING_IDS.map((id) => {
        const open = endings.includes(id);
        return (
          <Text key={id} style={[s.ending, !open && { color: colors.locked }]}>
            {open ? `${SCENES[id].emoji}  ${SCENES[id].ending!.title}` : '🔒  ???'}
          </Text>
        );
      })}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  body: { padding: 20, paddingBottom: 40 },
  h: { color: colors.flame, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1, fontSize: 13, marginTop: 22, marginBottom: 10 },
  card: { backgroundColor: colors.card, borderRadius: radius.md, padding: 14, marginBottom: 8, borderWidth: 1, borderColor: colors.cardBorder },
  cardTitle: { color: colors.text, fontWeight: '700', fontSize: 15, marginBottom: 4 },
  muted: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { color: colors.text, backgroundColor: colors.card, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, overflow: 'hidden', fontSize: 13 },
  ending: { color: colors.text, fontSize: 15, paddingVertical: 6 },
});
