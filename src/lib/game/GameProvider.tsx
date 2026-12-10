import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { act, newGame, resolveEvent, type ActionId, type GameState } from './engine';

const SAVE_KEY = 'token-tycoon/save';
const BEST_KEY = 'token-tycoon/best';

interface Ctx {
  ready: boolean;
  game: GameState | null;
  best: number;
  start: () => void;
  doAction: (id: ActionId) => void;
  answer: (key: string) => void;
}

const GameContext = createContext<Ctx | null>(null);

async function read<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  (value == null ? AsyncStorage.removeItem(key) : AsyncStorage.setItem(key, JSON.stringify(value))).catch(() => {});
}

export function GameProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [game, setGame] = useState<GameState | null>(null);
  const [best, setBest] = useState(0);

  useEffect(() => {
    Promise.all([read<GameState>(SAVE_KEY), read<number>(BEST_KEY)]).then(([g, b]) => {
      setGame(g?.history ? g : null);
      setBest(b ?? 0);
      setReady(true);
    });
  }, []);

  // Hər dəyişiklikdə yadda saxla; oyun bitəndə rekordu yenilə
  useEffect(() => {
    if (!ready) return;
    if (game?.ending) {
      write(SAVE_KEY, null);
      if (game.ending.netWorth > best) {
        setBest(game.ending.netWorth);
        write(BEST_KEY, game.ending.netWorth);
      }
    } else {
      write(SAVE_KEY, game);
    }
  }, [game, ready, best]);

  const start = useCallback(() => setGame(newGame()), []);
  const doAction = useCallback((id: ActionId) => setGame((g) => (g ? act(g, id) : g)), []);
  const answer = useCallback((key: string) => setGame((g) => (g ? resolveEvent(g, key) : g)), []);

  return <GameContext.Provider value={{ ready, game, best, start, doAction, answer }}>{children}</GameContext.Provider>;
}

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame GameProvider daxilində çağırılmalıdır');
  return ctx;
}
