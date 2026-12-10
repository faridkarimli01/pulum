import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { applyChoice, loadEndings, loadGame, newGame, recordEnding, saveGame } from './engine';
import { SCENES } from './story';
import type { Choice, GameState } from './types';

interface Ctx {
  ready: boolean;
  game: GameState | null;
  endings: string[];
  start: () => void;
  choose: (c: Choice) => void;
}

const GameContext = createContext<Ctx | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [game, setGame] = useState<GameState | null>(null);
  const [endings, setEndings] = useState<string[]>([]);

  useEffect(() => {
    Promise.all([loadGame(), loadEndings()]).then(([g, e]) => {
      setGame(g);
      setEndings(e);
      setReady(true);
    });
  }, []);

  const start = useCallback(() => {
    const g = newGame();
    setGame(g);
    saveGame(g);
  }, []);

  const choose = useCallback((c: Choice) => {
    setGame((prev) => {
      if (!prev) return prev;
      const next = applyChoice(prev, c);
      if (SCENES[next.sceneId].ending) {
        recordEnding(next.sceneId);
        setEndings((e) => (e.includes(next.sceneId) ? e : [...e, next.sceneId]));
        saveGame(null); // son — yadda saxlanılmış oyun silinir
      } else {
        saveGame(next);
      }
      return next;
    });
  }, []);

  return <GameContext.Provider value={{ ready, game, endings, start, choose }}>{children}</GameContext.Provider>;
}

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame GameProvider daxilində çağırılmalıdır');
  return ctx;
}
