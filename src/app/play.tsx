import Ionicons from '@expo/vector-icons/Ionicons';
import { Redirect, router } from 'expo-router';
import { useEffect, useRef, type ReactNode } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { tap, Tile } from '@/components/Tile';
import { Txt } from '@/components/Txt';
import {
  actions,
  costs,
  count,
  MAX_MONTHS,
  money,
  revenue,
  ROUNDS,
  runway,
  stage,
  valuation,
  type ActionGroup,
  type ActionInfo,
  type GameState,
} from '@/lib/game/engine';
import { useGame } from '@/lib/game/GameProvider';
import { colors, font, radius, type } from '@/lib/theme';
import { useReducedMotion } from '@/lib/useReducedMotion';

/**
 * Aşağı boşluq: Android-in naviqasiya zolağı (3 düymə və ya jest xətti) üçün sistemin verdiyi boşluq.
 * Bəzi cihazlar 0 qaytarır — onda da düymələr kənara yapışmasın deyə minimum 16 saxlayırıq.
 */
function bottomSpace(inset: number) {
  return Math.max(inset, 16);
}

const GROUPS: { id: ActionGroup; title: string }[] = [
  { id: 'team', title: 'Komanda və güc' },
  { id: 'product', title: 'Məhsul' },
  { id: 'money', title: 'Pul' },
];

export default function PlayScreen() {
  const { game, doAction, answer, start } = useGame();
  const insets = useSafeAreaInsets();
  useFeedbackHaptics(game);
  if (!game) return <Redirect href="/" />;

  const list = actions(game);
  const wait = list.find((a) => a.id === 'wait')!;
  const busy = !!game.event || !!game.ending;

  return (
    <SafeAreaView style={s.root} edges={['top']}>
      <Header game={game} />

      <ScrollView contentContainerStyle={[s.body, { paddingBottom: bottomSpace(insets.bottom) + 32 }]}>
        <RunwayPanel game={game} />
        <Ledger game={game} />
        <Meters game={game} />
        <FundingLadder game={game} />
        <ThisMonth game={game} />

        {GROUPS.map((g) => (
          <View key={g.id} style={s.group}>
            <Txt variant="heading" style={s.groupTitle} accessibilityRole="header">
              {g.title}
            </Txt>
            <View style={s.grid}>
              {list
                .filter((a) => a.group === g.id)
                .map((a) => (
                  <ActionTile key={a.id} a={a} disabled={busy} onPress={() => doAction(a.id)} />
                ))}
            </View>
          </View>
        ))}

        <Pressable
          onPress={() => {
            tap();
            doAction('wait');
          }}
          disabled={busy}
          accessibilityRole="button"
          style={({ pressed }) => [s.waitBtn, pressed && { opacity: 0.6 }]}
        >
          <Txt style={s.waitText}>{wait.title}</Txt>
          <Txt variant="small">{wait.desc}</Txt>
        </Pressable>

        {game.log.length > 1 && (
          <View style={s.group}>
            <Txt variant="heading" style={s.groupTitle} accessibilityRole="header">
              Əvvəlki aylar
            </Txt>
            {game.log.slice(1, 7).map((l, i) => (
              <Txt key={i} variant="small" style={s.logLine}>
                {l}
              </Txt>
            ))}
          </View>
        )}
      </ScrollView>

      {game.event && (
        <Sheet>
          <Txt variant="small">Bu ay gözlənilməz bir şey oldu</Txt>
          <Txt variant="title" style={{ marginTop: 6 }}>
            {game.event.title}
          </Txt>
          <Txt variant="body" style={s.sheetText}>
            {game.event.text}
          </Txt>
          <View style={{ gap: 10 }}>
            {game.event.options.map((o, i) => (
              <Tile key={o.key} tone={i === 0 ? 'gold' : 'violet'} onPress={() => answer(o.key)} label={o.label}>
                <Txt style={[s.choice, i === 0 && { color: colors.goldInk }]}>{o.label}</Txt>
              </Tile>
            ))}
          </View>
        </Sheet>
      )}

      {game.ending && <EndScreen game={game} onRestart={start} />}
    </SafeAreaView>
  );
}

// ---------- başlıq: ay və mərhələ ----------

function Header({ game }: { game: GameState }) {
  const pct = (game.month / MAX_MONTHS) * 100;
  return (
    <View style={s.header}>
      <Pressable onPress={() => router.back()} hitSlop={12} accessibilityRole="button" accessibilityLabel="Baş menyu" style={s.back}>
        <Ionicons name="chevron-back" size={22} color={colors.gold} />
      </Pressable>
      <View style={{ flex: 1 }}>
        <Txt style={s.monthText}>
          Ay {game.month} <Txt variant="small">/ {MAX_MONTHS}</Txt>
        </Txt>
        <View style={s.monthTrack}>
          <View style={[s.monthFill, { width: `${pct}%` }]} />
        </View>
      </View>
      <View style={s.stagePill}>
        <Txt style={s.stageText}>{stage(game)}</Txt>
      </View>
    </View>
  );
}

// ---------- əsas element: kassa və runway plitələri ----------

const RUNWAY_SLOTS = 12;

function RunwayPanel({ game }: { game: GameState }) {
  const rw = runway(game);
  const profitable = rw === Infinity;
  const filled = profitable ? RUNWAY_SLOTS : Math.min(RUNWAY_SLOTS, Math.floor(rw));
  const danger = !profitable && rw < 4;
  const tone = profitable ? colors.mint : danger ? colors.coral : colors.gold;
  const delta = game.change?.cash;

  const caption = profitable
    ? 'Gəlir xərcləri örtür. Şirkət özünü saxlayır.'
    : danger
      ? `Pul ${rw < 1 ? 'bu ay' : `${Math.floor(rw)} aya`} bitir. Gəliri artır və ya investor tap.`
      : `Bu xərclə ${Math.floor(rw)} ay davam edə bilərsən.`;

  return (
    <View style={[s.panel, danger && { borderColor: colors.coral }]}>
      <View style={s.cashRow}>
        <Txt variant="small">Kassa</Txt>
        {delta != null && delta !== 0 && (
          <Txt style={[s.delta, { color: delta > 0 ? colors.mint : colors.coral }]}>
            {delta > 0 ? '+' : '−'}
            {money(Math.abs(delta))} bu ay
          </Txt>
        )}
      </View>
      <Txt variant="hero" style={{ color: danger ? colors.coral : colors.paper }} accessibilityLabel={`Kassa ${money(game.cash)}`}>
        {money(game.cash)}
      </Txt>

      <View style={s.runway} accessibilityLabel={profitable ? 'Şirkət gəlirlidir' : `Runway ${Math.floor(rw)} ay`}>
        {Array.from({ length: RUNWAY_SLOTS }, (_, i) => (
          <View key={i} style={[s.slot, i < filled ? { backgroundColor: tone, borderColor: tone } : null]} />
        ))}
      </View>
      <Txt variant="small" style={{ color: danger ? colors.coral : colors.lilac }}>
        {caption}
      </Txt>
    </View>
  );
}

// ---------- istifadəçi, gəlir, xərc ----------

function Ledger({ game }: { game: GameState }) {
  const du = game.change?.users ?? 0;
  const pct = game.users - du > 0 ? (du / (game.users - du)) * 100 : 0;
  return (
    <View style={s.ledger}>
      <Figure label="İstifadəçi" value={count(game.users)} note={du !== 0 ? `${du > 0 ? '+' : '−'}${Math.abs(pct).toFixed(0)}%` : undefined} good={du > 0} />
      <View style={s.vrule} />
      <Figure label="Gəlir, aylıq" value={money(revenue(game))} />
      <View style={s.vrule} />
      <Figure label="Xərc, aylıq" value={money(costs(game))} />
    </View>
  );
}

function Figure({ label, value, note, good }: { label: string; value: string; note?: string; good?: boolean }) {
  return (
    <View style={{ flex: 1 }}>
      <Txt variant="small">{label}</Txt>
      <Txt variant="number" style={{ marginTop: 2 }}>
        {value}
      </Txt>
      {note && <Txt style={[s.note, { color: good ? colors.mint : colors.coral }]}>{note}</Txt>}
    </View>
  );
}

// ---------- model və hype ----------

function Meters({ game }: { game: GameState }) {
  const items = [
    { label: 'Model', value: game.quality, d: game.change?.quality ?? 0, color: colors.mint, hint: `${game.engineers} mühəndis, ${game.gpus} GPU` },
    { label: 'Hype', value: game.hype, d: game.change?.hype ?? 0, color: colors.gold, hint: 'Hər ay bir az sönür' },
  ];
  return (
    <View style={s.meters}>
      {items.map((m) => (
        <View key={m.label} style={{ flex: 1 }} accessibilityLabel={`${m.label} ${Math.round(m.value)} / 100`}>
          <View style={s.meterHead}>
            <Txt style={s.meterLabel}>{m.label}</Txt>
            <Txt style={s.meterValue}>{Math.round(m.value)}</Txt>
          </View>
          <View style={s.meterTrack}>
            <View style={[s.meterFill, { width: `${Math.max(2, m.value)}%`, backgroundColor: m.color }]} />
          </View>
          <Txt variant="small" style={{ fontSize: type.xs, marginTop: 4 }}>
            {m.hint}
          </Txt>
        </View>
      ))}
    </View>
  );
}

// ---------- maliyyələşmə nərdivanı (həqiqi ardıcıllıq) ----------

function FundingLadder({ game }: { game: GameState }) {
  const steps = ['Pre-seed', ...ROUNDS.map((r) => r.name.replace('Series ', '')), 'IPO'];
  const current = game.roundsRaised; // 0 = Pre-seed
  const v = valuation(game);
  return (
    <View style={s.panelQuiet}>
      <View style={s.ladder}>
        {steps.map((name, i) => {
          const done = i < current;
          const here = i === current;
          return (
            <View key={name} style={s.step}>
              <View style={[s.stepBar, (done || here) && { backgroundColor: here ? colors.gold : colors.lilac }]} />
              <Txt style={[s.stepName, here && { color: colors.gold, fontFamily: font.semibold }, done && { color: colors.lilac }]}>{name}</Txt>
            </View>
          );
        })}
      </View>
      <Txt variant="small" style={{ marginTop: 10 }}>
        Şirkətin dəyəri <Txt style={s.inlineStrong}>{money(v)}</Txt>, səndə{' '}
        <Txt style={s.inlineStrong}>{Math.round(game.equity * 100)}%</Txt> pay. IPO üçün $1B lazımdır.
      </Txt>
    </View>
  );
}

// ---------- "Bu ay" — hərəkətə cavab olan yeganə animasiya ----------

function ThisMonth({ game }: { game: GameState }) {
  const reduced = useReducedMotion();
  const anim = useRef(new Animated.Value(1)).current;
  const headline = game.log[0]?.replace(/^Ay \d+: /, '');

  useEffect(() => {
    if (reduced) return;
    anim.setValue(0);
    Animated.spring(anim, { toValue: 1, useNativeDriver: true, speed: 14, bounciness: 6 }).start();
  }, [game.month, game.log.length, reduced, anim]);

  if (!headline) return null;
  return (
    <Animated.View
      accessibilityLiveRegion="polite"
      style={[
        s.news,
        { opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] },
      ]}
    >
      <Txt variant="small" style={{ color: colors.gold }}>
        {game.change ? 'Keçən ayın nəticəsi' : 'Başlanğıc'}
      </Txt>
      <Txt variant="body" style={{ marginTop: 4 }}>
        {headline}
      </Txt>
    </Animated.View>
  );
}

// ---------- hərəkət plitəsi ----------

function ActionTile({ a, disabled, onPress }: { a: ActionInfo; disabled: boolean; onPress: () => void }) {
  const locked = !!a.locked;
  const gold = a.group === 'money' && !locked;
  return (
    <Tile
      tone={gold ? 'gold' : 'violet'}
      disabled={locked || disabled}
      onPress={onPress}
      style={s.cell}
      label={`${a.title}. ${locked ? a.locked : `${a.desc}. Qiymət: ${a.cost}`}`}
    >
      <Txt style={[s.emoji, locked && { opacity: 0.4 }]}>{a.emoji}</Txt>
      <Txt style={[s.actTitle, gold && { color: colors.goldInk }, locked && { color: colors.dim }]}>{a.title}</Txt>
      <Txt variant="small" style={[s.actDesc, gold && { color: colors.goldInk }, locked && { color: colors.dim }]}>
        {locked ? a.locked : a.desc}
      </Txt>
      {!locked && !!a.cost && <Txt style={[s.actCost, gold && { color: colors.goldInk }]}>{a.cost}</Txt>}
    </Tile>
  );
}

// ---------- hadisə vərəqi (aşağıdan qalxır) ----------

function Sheet({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion();
  const insets = useSafeAreaInsets();
  const y = useRef(new Animated.Value(reduced ? 0 : 400)).current;
  useEffect(() => {
    if (reduced) return y.setValue(0);
    Animated.spring(y, { toValue: 0, useNativeDriver: true, speed: 16, bounciness: 4 }).start();
  }, [reduced, y]);
  return (
    <View style={s.scrim} accessibilityViewIsModal>
      <Animated.View style={[s.sheet, { paddingBottom: bottomSpace(insets.bottom) + 24, transform: [{ translateY: y }] }]}>{children}</Animated.View>
    </View>
  );
}

// ---------- son ekranı ----------

function EndScreen({ game, onRestart }: { game: GameState; onRestart: () => void }) {
  const e = game.ending!;
  const win = e.id === 'ipo' || e.id === 'acquired' || e.id === 'agi';
  const insets = useSafeAreaInsets();
  return (
    <View style={[s.end, { paddingTop: insets.top + 40, paddingBottom: bottomSpace(insets.bottom) + 24 }]} accessibilityViewIsModal>
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <Txt variant="small">Oyun bitdi, ay {game.month}</Txt>
        <Txt style={[s.endTitle, { color: win ? colors.gold : colors.coral }]} accessibilityRole="header">
          {e.title}
        </Txt>
        <Txt variant="body" style={{ color: colors.lilac, marginTop: 14 }}>
          {e.text.replace(/^Ay \d+: /, '')}
        </Txt>
        <Txt variant="small" style={{ marginTop: 32 }}>
          Təsisçi kimi qazancın
        </Txt>
        <Txt variant="hero" style={{ color: win ? colors.gold : colors.paper }}>
          {money(e.netWorth)}
        </Txt>
      </View>
      <View style={{ gap: 12 }}>
        <Tile tone="gold" onPress={onRestart} label="Yeni şirkət qur">
          <Txt style={s.endBtnGold}>Yeni şirkət qur</Txt>
        </Tile>
        <Tile onPress={() => router.replace('/')} label="Baş menyu">
          <Txt style={s.endBtn}>Baş menyu</Txt>
        </Tile>
      </View>
    </View>
  );
}

// ---------- vibrasiya: investisiya, IPO, iflas ----------

function useFeedbackHaptics(game: GameState | null) {
  const prev = useRef<GameState | null>(null);
  useEffect(() => {
    const p = prev.current;
    if (p && game) {
      if (game.roundsRaised > p.roundsRaised) tap('success');
      if (game.ending && !p.ending) tap(game.ending.id === 'bankrupt' || game.ending.id === 'zombie' ? 'warning' : 'success');
      if (game.event && !p.event) tap('warning');
    }
    prev.current = game;
  }, [game]);
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.ground },
  body: { padding: 16, gap: 12, maxWidth: 640, width: '100%', alignSelf: 'center' },

  header: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 10 },
  back: { width: 40, height: 40, borderRadius: radius.pill, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  monthText: { fontFamily: font.heavy, fontSize: type.md },
  monthTrack: { height: 4, borderRadius: radius.pill, backgroundColor: colors.surface, marginTop: 6, overflow: 'hidden' },
  monthFill: { height: '100%', backgroundColor: colors.lilac },
  stagePill: { backgroundColor: colors.gold, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 6 },
  stageText: { fontFamily: font.heavy, fontSize: type.sm, color: colors.goldInk },

  panel: { backgroundColor: colors.surface, borderRadius: radius.panel, padding: 20, borderWidth: 1.5, borderColor: colors.surface },
  panelQuiet: { paddingHorizontal: 4, paddingVertical: 6 },
  cashRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  delta: { fontFamily: font.semibold, fontSize: type.sm },
  runway: { flexDirection: 'row', gap: 5, marginTop: 16, marginBottom: 10 },
  slot: { flex: 1, height: 22, borderRadius: 5, borderWidth: 1.5, borderColor: colors.line },

  ledger: { flexDirection: 'row', paddingVertical: 6, paddingHorizontal: 4, gap: 12 },
  vrule: { width: 1, backgroundColor: colors.line },
  note: { fontFamily: font.semibold, fontSize: type.xs, marginTop: 2 },

  meters: { flexDirection: 'row', gap: 16, paddingHorizontal: 4 },
  meterHead: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  meterLabel: { fontFamily: font.semibold, fontSize: type.sm },
  meterValue: { fontFamily: font.heavy, fontSize: type.sm },
  meterTrack: { height: 10, borderRadius: radius.pill, backgroundColor: colors.surface, overflow: 'hidden' },
  meterFill: { height: '100%', borderRadius: radius.pill },

  ladder: { flexDirection: 'row', gap: 4 },
  step: { flex: 1 },
  stepBar: { height: 6, borderRadius: radius.pill, backgroundColor: colors.surface },
  stepName: { fontSize: type.xs, color: colors.dim, marginTop: 6 },
  inlineStrong: { fontFamily: font.semibold, color: colors.paper, fontSize: type.sm },

  news: { borderLeftWidth: 3, borderLeftColor: colors.gold, paddingLeft: 14, paddingVertical: 4, marginVertical: 4 },

  group: { marginTop: 14 },
  groupTitle: { marginBottom: 10, paddingHorizontal: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  cell: { width: '47%', flexGrow: 1 },
  emoji: { fontSize: 26, lineHeight: 32 },
  actTitle: { fontFamily: font.heavy, fontSize: type.md, marginTop: 6 },
  actDesc: { marginTop: 2, fontSize: type.xs, lineHeight: type.xs * 1.4 },
  actCost: { fontFamily: font.semibold, fontSize: type.sm, color: colors.gold, marginTop: 10 },

  waitBtn: { alignItems: 'center', paddingVertical: 16, marginTop: 6 },
  waitText: { fontFamily: font.semibold, fontSize: type.md, color: colors.lilac, textDecorationLine: 'underline' },
  logLine: { marginBottom: 6, paddingHorizontal: 4 },

  scrim: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#100A30B3', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, maxWidth: 640, width: '100%', alignSelf: 'center' },
  sheetText: { color: colors.lilac, marginTop: 10, marginBottom: 20 },
  choice: { fontFamily: font.semibold, fontSize: type.md, textAlign: 'center' },

  end: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.ground, paddingHorizontal: 24 },
  endTitle: { fontFamily: font.heavy, fontSize: 44, lineHeight: 46, letterSpacing: -1.5, marginTop: 8 },
  endBtnGold: { fontFamily: font.heavy, fontSize: type.lg, color: colors.goldInk, textAlign: 'center' },
  endBtn: { fontFamily: font.semibold, fontSize: type.md, textAlign: 'center' },
});
