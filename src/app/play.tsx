import type { ReactNode } from 'react';
import { Redirect, router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  actions,
  count,
  costs,
  IPO_VALUATION,
  MAX_MONTHS,
  money,
  revenue,
  runway,
  stage,
  valuation,
  type GameState,
} from '@/lib/game/engine';
import { useGame } from '@/lib/game/GameProvider';
import { colors, mono, radius } from '@/lib/theme';

export default function PlayScreen() {
  const { game, doAction, answer, start } = useGame();
  if (!game) return <Redirect href="/" />;

  const rw = runway(game);
  const val = valuation(game);

  return (
    <SafeAreaView style={s.root} edges={['top', 'bottom']}>
      <View style={s.topBar}>
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <Text style={s.topLink}>‹ Menyu</Text>
        </Pressable>
        <Text style={s.month}>
          Ay {game.month}/{MAX_MONTHS}
        </Text>
        <Text style={s.stage}>{stage(game)}</Text>
      </View>

      <ScrollView contentContainerStyle={s.body}>
        <View style={s.hero}>
          <Text style={s.heroLabel}>Nağd pul</Text>
          <Text style={[s.heroValue, game.cash < 50_000 && { color: colors.danger }]}>{money(game.cash)}</Text>
          <Text style={[s.heroSub, { color: game.lastNet >= 0 ? colors.neon : colors.danger }]}>
            {game.lastNet >= 0 ? '▲' : '▼'} {money(Math.abs(game.lastNet))}/ay ·{' '}
            <Text style={{ color: rw < 4 ? colors.danger : colors.muted }}>
              {rw === Infinity ? 'Gəlirlidir 🎉' : `Runway: ${rw.toFixed(1)} ay`}
            </Text>
          </Text>
          <Spark game={game} />
        </View>

        <View style={s.grid}>
          <Stat label="İstifadəçilər" value={count(game.users)} />
          <Stat label="Gəlir / ay" value={money(revenue(game))} />
          <Stat label="Xərc / ay" value={money(costs(game))} />
          <Stat label="Komanda · GPU" value={`${game.engineers} · ${game.gpus}`} />
          <Stat label="Dəyər" value={money(val)} />
          <Stat label="Sənin payın" value={`${Math.round(game.equity * 100)}%`} />
        </View>

        <Bar label="Model keyfiyyəti" value={game.quality} color={colors.accent} />
        <Bar label="Hype" value={game.hype} color={colors.gold} />
        <Bar label="IPO-ya doğru" value={Math.min(100, (val / IPO_VALUATION) * 100)} color={colors.neon} suffix={`${money(val)} / $1B`} />

        <Text style={s.h}>Bu ay nə edirsən?</Text>
        {actions(game).map((a) => (
          <Pressable
            key={a.id}
            disabled={!!a.locked || !!game.event || !!game.ending}
            onPress={() => doAction(a.id)}
            style={({ pressed }) => [s.action, a.locked && s.actionLocked, a.id === 'ipo' && !a.locked && s.actionIpo, pressed && { opacity: 0.75 }]}
          >
            <Text style={s.actionEmoji}>{a.locked ? '🔒' : a.emoji}</Text>
            <View style={{ flex: 1 }}>
              <Text style={[s.actionTitle, a.locked && { color: colors.locked }]}>{a.title}</Text>
              <Text style={s.actionDesc}>{a.locked ?? a.desc}</Text>
            </View>
            <Text style={[s.actionCost, a.locked && { color: colors.locked }]}>{a.cost}</Text>
          </Pressable>
        ))}

        <Text style={s.h}>Xəbər lenti</Text>
        {game.log.slice(0, 8).map((l, i) => (
          <Text key={i} style={[s.log, i === 0 && { color: colors.text }]}>
            {l}
          </Text>
        ))}
      </ScrollView>

      {game.event && (
        <Overlay>
          <Text style={s.modalKicker}>Hadisə</Text>
          <Text style={s.modalTitle}>{game.event.title}</Text>
          <Text style={s.modalText}>{game.event.text}</Text>
          {game.event.options.map((o) => (
            <Pressable key={o.key} onPress={() => answer(o.key)} style={({ pressed }) => [s.modalBtn, pressed && { opacity: 0.8 }]}>
              <Text style={s.modalBtnText}>{o.label}</Text>
            </Pressable>
          ))}
        </Overlay>
      )}

      {game.ending && (
        <Overlay>
          <Text style={s.modalKicker}>Oyun bitdi · Ay {game.month}</Text>
          <Text style={s.modalTitle}>{game.ending.title}</Text>
          <Text style={s.modalText}>{game.ending.text}</Text>
          <Text style={s.netWorthLabel}>Təsisçinin sərvəti</Text>
          <Text style={s.netWorth}>{money(game.ending.netWorth)}</Text>
          <Pressable onPress={start} style={({ pressed }) => [s.modalBtn, s.modalPrimary, pressed && { opacity: 0.8 }]}>
            <Text style={[s.modalBtnText, { color: colors.bgDeep }]}>Yeni startap</Text>
          </Pressable>
          <Pressable onPress={() => router.replace('/')} style={({ pressed }) => [s.modalBtn, pressed && { opacity: 0.8 }]}>
            <Text style={s.modalBtnText}>Baş menyu</Text>
          </Pressable>
        </Overlay>
      )}
    </SafeAreaView>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={s.stat}>
      <Text style={s.statLabel}>{label}</Text>
      <Text style={s.statValue}>{value}</Text>
    </View>
  );
}

function Bar({ label, value, color, suffix }: { label: string; value: number; color: string; suffix?: string }) {
  return (
    <View style={{ marginTop: 12 }}>
      <View style={s.barRow}>
        <Text style={s.statLabel}>{label}</Text>
        <Text style={[s.statLabel, { color: colors.text }]}>{suffix ?? Math.round(value)}</Text>
      </View>
      <View style={s.barTrack}>
        <View style={[s.barFill, { width: `${Math.max(2, Math.min(100, value))}%`, backgroundColor: color }]} />
      </View>
    </View>
  );
}

/** Son 24 ayın nağd pul tarixçəsi — sadə sütun qrafiki. */
function Spark({ game }: { game: GameState }) {
  const vals = game.history.map((h) => h.cash);
  const max = Math.max(...vals.map(Math.abs), 1);
  return (
    <View style={s.spark}>
      {vals.map((v, i) => (
        <View
          key={i}
          style={{
            flex: 1,
            height: `${Math.max(4, (Math.abs(v) / max) * 100)}%`,
            backgroundColor: v < 0 ? colors.danger : i === vals.length - 1 ? colors.neon : colors.accent,
            opacity: i === vals.length - 1 ? 1 : 0.55,
            borderRadius: 2,
          }}
        />
      ))}
    </View>
  );
}

function Overlay({ children }: { children: ReactNode }) {
  return (
    <View style={s.overlay}>
      <View style={s.modal}>{children}</View>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 12, backgroundColor: colors.bgDeep, borderBottomWidth: 1, borderBottomColor: colors.cardBorder },
  topLink: { color: colors.neon, fontWeight: '700', fontSize: 15 },
  month: { color: colors.text, fontWeight: '800', fontSize: 15, ...mono },
  stage: { color: colors.gold, fontWeight: '800', fontSize: 13, backgroundColor: '#FFC94A1A', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, overflow: 'hidden' },
  body: { padding: 16, paddingBottom: 40 },
  hero: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 18, borderWidth: 1, borderColor: colors.cardBorder },
  heroLabel: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  heroValue: { color: colors.text, fontSize: 38, fontWeight: '800', letterSpacing: -1, marginTop: 2, ...mono },
  heroSub: { fontSize: 13, fontWeight: '700', marginTop: 2, ...mono },
  spark: { flexDirection: 'row', alignItems: 'flex-end', gap: 3, height: 44, marginTop: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  stat: { width: '31%', flexGrow: 1, backgroundColor: colors.card, borderRadius: radius.md, padding: 12, borderWidth: 1, borderColor: colors.cardBorder },
  statLabel: { color: colors.muted, fontSize: 12, fontWeight: '600' },
  statValue: { color: colors.text, fontSize: 17, fontWeight: '800', marginTop: 4, ...mono },
  barRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  barTrack: { height: 8, backgroundColor: colors.card, borderRadius: 999, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 999 },
  h: { color: colors.neon, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1, fontSize: 12, marginTop: 24, marginBottom: 10 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.card, borderRadius: radius.md, padding: 14, marginBottom: 8, borderWidth: 1, borderColor: colors.cardBorder },
  actionLocked: { backgroundColor: 'transparent' },
  actionIpo: { borderColor: colors.gold, backgroundColor: '#FFC94A1A' },
  actionEmoji: { fontSize: 24 },
  actionTitle: { color: colors.text, fontSize: 15, fontWeight: '700' },
  actionDesc: { color: colors.muted, fontSize: 12, marginTop: 2 },
  actionCost: { color: colors.gold, fontSize: 12, fontWeight: '700', maxWidth: 110, textAlign: 'right' },
  log: { color: colors.muted, fontSize: 13, lineHeight: 19, marginBottom: 6 },
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#05031099', justifyContent: 'center', padding: 20 },
  modal: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 22, borderWidth: 1, borderColor: colors.accent },
  modalKicker: { color: colors.accent, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 1, fontSize: 12 },
  modalTitle: { color: colors.text, fontSize: 24, fontWeight: '800', marginTop: 6 },
  modalText: { color: colors.muted, fontSize: 15, lineHeight: 22, marginTop: 10, marginBottom: 16 },
  modalBtn: { borderWidth: 1, borderColor: colors.cardBorder, borderRadius: radius.md, padding: 14, marginTop: 8, alignItems: 'center' },
  modalPrimary: { backgroundColor: colors.neon, borderColor: colors.neon },
  modalBtnText: { color: colors.text, fontWeight: '700', fontSize: 15 },
  netWorthLabel: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  netWorth: { color: colors.gold, fontSize: 34, fontWeight: '800', marginBottom: 8, ...mono },
});
