import AsyncStorage from '@react-native-async-storage/async-storage';
import { SCENES, START_SCENE } from './story';
import type { Choice, GameState, ItemId, Requirement } from './types';

export const MAX_ENERJI = 10;
const SAVE_KEY = 'baku-story/save';
const ENDINGS_KEY = 'baku-story/endings';

export function newGame(): GameState {
  return { sceneId: START_SCENE, stats: { pul: 20, enerji: 8, etibar: 0 }, items: [], flags: [], visited: [SCENES[START_SCENE].place] };
}

/** Şərt ödənmirsə səbəbi qaytarır, ödənirsə null. */
export function lockReason(s: GameState, r?: Requirement): string | null {
  if (!r) return null;
  if (r.notFlag && s.flags.includes(r.notFlag)) return 'Artıq edilib';
  if (r.items?.some((i) => !s.items.includes(i))) return 'Lazımi əşya yoxdur';
  if (r.minPul != null && s.stats.pul < r.minPul) return `${r.minPul} ₼ lazımdır`;
  if (r.minEtibar != null && s.stats.etibar < r.minEtibar) return `${r.minEtibar} etibar lazımdır`;
  return null;
}

export function visibleChoices(s: GameState): { choice: Choice; locked: string | null }[] {
  return SCENES[s.sceneId].choices
    .map((choice) => ({ choice, locked: lockReason(s, choice.requires) }))
    .filter(({ choice, locked }) => !(choice.hidden && locked));
}

export function applyChoice(s: GameState, c: Choice): GameState {
  const d = c.delta ?? {};
  const stats = {
    pul: Math.max(0, s.stats.pul + (d.pul ?? 0)),
    enerji: Math.min(MAX_ENERJI, s.stats.enerji + (d.enerji ?? 0)),
    etibar: s.stats.etibar + (d.etibar ?? 0),
  };
  const items = [...s.items];
  for (const i of c.giveItems ?? []) if (!items.includes(i)) items.push(i as ItemId);
  const flags = c.setFlag && !s.flags.includes(c.setFlag) ? [...s.flags, c.setFlag] : s.flags;

  const next: GameState = { ...s, stats, items, flags };
  let to = typeof c.to === 'function' ? c.to(next) : c.to;
  if (stats.enerji <= 0 && !SCENES[to]?.ending) to = 'end_tired';
  if (!SCENES[to]) throw new Error(`Naməlum səhnə: ${to}`);

  const place = SCENES[to].place;
  const visited = s.visited.includes(place) ? s.visited : [...s.visited, place];
  return { ...next, sceneId: to, visited };
}

async function safeGet<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export async function loadGame(): Promise<GameState | null> {
  const g = await safeGet<GameState>(SAVE_KEY);
  return g && SCENES[g.sceneId] ? g : null;
}

export async function saveGame(s: GameState | null) {
  try {
    if (s) await AsyncStorage.setItem(SAVE_KEY, JSON.stringify(s));
    else await AsyncStorage.removeItem(SAVE_KEY);
  } catch {}
}

export async function loadEndings(): Promise<string[]> {
  return (await safeGet<string[]>(ENDINGS_KEY)) ?? [];
}

export async function recordEnding(id: string) {
  const list = await loadEndings();
  if (!list.includes(id)) {
    try {
      await AsyncStorage.setItem(ENDINGS_KEY, JSON.stringify([...list, id]));
    } catch {}
  }
}
