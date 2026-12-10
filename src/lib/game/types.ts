export type ItemId = 'buta' | 'ulduz' | 'dalga' | 'xerite' | 'cay';

export interface Stats {
  pul: number; // manat
  enerji: number;
  etibar: number; // şəhər əhlinin sənə inamı
}

export interface GameState {
  sceneId: string;
  stats: Stats;
  items: ItemId[];
  flags: string[];
  visited: string[]; // place adları
}

export interface Requirement {
  items?: ItemId[];
  minPul?: number;
  minEtibar?: number;
  notFlag?: string;
}

export interface Choice {
  label: string;
  to: string | ((s: GameState) => string);
  /** Mənfi = xərc, müsbət = qazanc. */
  delta?: Partial<Stats>;
  giveItems?: ItemId[];
  setFlag?: string;
  requires?: Requirement;
  /** Şərt ödənmirsə düyməni tamamilə gizlət (əks halda kilidli göstərilir). */
  hidden?: boolean;
}

export interface Ending {
  title: string;
  kind: 'true' | 'good' | 'bad';
}

export interface Scene {
  id: string;
  place: string;
  emoji: string;
  title: string;
  text: string;
  choices: Choice[];
  ending?: Ending;
}
