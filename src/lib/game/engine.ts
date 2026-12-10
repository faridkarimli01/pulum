/**
 * Token Tycoon — saf oyun məntiqi (React/AsyncStorage-dən asılı deyil, test etmək asandır).
 * Hər gediş = 1 ay. Oyunçu bir hərəkət seçir, sonra ay bağlanır: istifadəçilər böyüyür, gəlir/xərc hesablanır,
 * bəzən təsadüfi hadisə baş verir.
 */

export const MAX_MONTHS = 60;
export const IPO_VALUATION = 1_000_000_000;

export type ActionId = 'wait' | 'hire' | 'gpu' | 'train' | 'marketing' | 'ship' | 'raise' | 'ipo';
export type EndingId = 'ipo' | 'acquired' | 'agi' | 'bankrupt' | 'zombie';

export interface Round {
  name: string;
  amount: number;
  dilution: number; // 0..1
  needUsers: number;
  needRevenue: number; // aylıq
  needQuality: number;
}

export const ROUNDS: Round[] = [
  { name: 'Seed', amount: 1_500_000, dilution: 0.2, needUsers: 2_000, needRevenue: 0, needQuality: 20 },
  { name: 'Series A', amount: 12_000_000, dilution: 0.2, needUsers: 25_000, needRevenue: 50_000, needQuality: 40 },
  { name: 'Series B', amount: 60_000_000, dilution: 0.15, needUsers: 250_000, needRevenue: 500_000, needQuality: 60 },
  { name: 'Series C', amount: 250_000_000, dilution: 0.12, needUsers: 1_000_000, needRevenue: 2_500_000, needQuality: 75 },
];

export interface GameEvent {
  id: string;
  title: string;
  text: string;
  options: { label: string; key: string }[];
}

export interface Ending {
  id: EndingId;
  title: string;
  text: string;
  netWorth: number; // təsisçinin sərvəti
}

export interface Change {
  cash: number;
  users: number;
  quality: number;
  hype: number;
}

export interface GameState {
  seed: number;
  month: number;
  cash: number;
  users: number;
  quality: number; // 0..100
  hype: number; // 0..100
  engineers: number;
  gpus: number;
  equity: number; // təsisçinin payı, 0..1
  roundsRaised: number;
  lastNet: number;
  /** Son gedişdə nə dəyişdi — UI-da "Bu ay" kartı üçün. */
  change: Change | null;
  history: { cash: number; users: number }[];
  log: string[];
  event: GameEvent | null;
  ending: Ending | null;
}

// ---------- köməkçilər ----------

function rand(s: GameState): number {
  // mulberry32 — seed vəziyyətdə saxlanılır, oyun təkrarlana biləndir
  let t = (s.seed = (s.seed + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export function money(v: number): string {
  const sign = v < 0 ? '-' : '';
  const a = Math.abs(v);
  if (a >= 1e9) return `${sign}$${(a / 1e9).toFixed(2)}B`;
  if (a >= 1e6) return `${sign}$${(a / 1e6).toFixed(1)}M`;
  if (a >= 1e3) return `${sign}$${(a / 1e3).toFixed(0)}K`;
  return `${sign}$${Math.round(a)}`;
}

export function count(v: number): string {
  // aşağı yuvarlaqlaşdır: 1 970 "2.0K" görünməsin ki, şərt ödənib kimi oxunmasın
  if (v >= 1e6) return `${(Math.floor(v / 1e4) / 100).toFixed(2)}M`;
  if (v >= 1e3) return `${(Math.floor(v / 100) / 10).toFixed(1)}K`;
  return `${Math.round(v)}`;
}

// ---------- iqtisadiyyat ----------

/** Ünvanlanabilən bazar: zəif modelə az adam pul ödəyər. */
export const tam = (s: GameState) => 20_000 + s.quality * s.quality * 900;
export const arpu = (s: GameState) => 0.3 + s.quality / 35; // aylıq $/istifadəçi
export const revenue = (s: GameState) => s.users * arpu(s);
export const costs = (s: GameState) => 3_000 + s.engineers * 5_000 + s.gpus * 200 + s.users * 0.06;
export const valuation = (s: GameState) =>
  revenue(s) * 12 * (8 + s.hype / 6) + s.quality * s.quality * 1_500 + s.users * 20;
export const runway = (s: GameState) => {
  const burn = costs(s) - revenue(s);
  return burn <= 0 ? Infinity : s.cash / burn;
};
export const stage = (s: GameState) => (s.roundsRaised === 0 ? 'Pre-seed' : ROUNDS[s.roundsRaised - 1].name);
export const nextRound = (s: GameState): Round | null => ROUNDS[s.roundsRaised] ?? null;

const hireCount = (s: GameState) => Math.ceil(s.engineers * 0.3) + 1;
const gpuCount = (s: GameState) => Math.ceil(s.gpus * 0.5) + 8;
const marketingSpend = (s: GameState) => Math.min(5_000_000, Math.max(20_000, Math.round(s.cash * 0.1)));
const trainCost = (s: GameState) => s.gpus * 300 + 3_000;

export function newGame(seed = Date.now() % 2147483647): GameState {
  return {
    seed,
    month: 1,
    cash: 200_000,
    users: 300,
    quality: 8,
    hype: 10,
    engineers: 0,
    gpus: 0,
    equity: 1,
    roundsRaised: 0,
    lastNet: 0,
    change: null,
    history: [{ cash: 200_000, users: 300 }],
    log: ['Ay 1: Bakıda kiçik bir ofis, $200K "dostlar və ailə" pulu və böyük bir ideya. Uğurlar!'],
    event: null,
    ending: null,
  };
}

// ---------- hərəkətlər ----------

export type ActionGroup = 'team' | 'product' | 'money' | 'other';

export interface ActionInfo {
  id: ActionId;
  group: ActionGroup;
  emoji: string;
  title: string;
  desc: string;
  cost: string;
  locked: string | null;
}

export function actions(s: GameState): ActionInfo[] {
  const r = nextRound(s);
  const raiseReason = (() => {
    if (!r) return 'Bütün raundlar bağlanıb';
    const miss: string[] = [];
    if (s.users < r.needUsers) miss.push(`${count(r.needUsers)} istifadəçi`);
    if (revenue(s) < r.needRevenue) miss.push(`${money(r.needRevenue)}/ay gəlir`);
    if (s.quality < r.needQuality) miss.push(`model ${r.needQuality}+`);
    return miss.length ? `Lazımdır: ${miss.join(', ')}` : null;
  })();
  const v = valuation(s);
  return [
    { id: 'hire', group: 'team', emoji: '👩‍💻', title: 'Mühəndis tut', desc: `+${hireCount(s)} nəfər, hərəyə $5K/ay maaş`, cost: money(hireCount(s) * 4_000), locked: s.cash < hireCount(s) * 4_000 ? 'Pul çatmır' : null },
    { id: 'gpu', group: 'team', emoji: '🖥️', title: 'GPU al', desc: `+${gpuCount(s)} GPU, hərəyə $200/ay elektrik`, cost: money(gpuCount(s) * 1_500), locked: s.cash < gpuCount(s) * 1_500 ? 'Pul çatmır' : null },
    { id: 'train', group: 'product', emoji: '🧠', title: 'Modeli öyrət', desc: 'Keyfiyyət artır, istifadəçi daha çox ödəyir', cost: money(trainCost(s)), locked: s.gpus < 8 ? 'Əvvəl ən azı 8 GPU al' : s.engineers < 1 ? 'Əvvəl mühəndis tut' : s.cash < trainCost(s) ? 'Pul çatmır' : null },
    { id: 'ship', group: 'product', emoji: '🚀', title: 'Funksiya burax', desc: 'Komanda nə qədər böyükdürsə, artım o qədər güclü', cost: 'Pulsuz', locked: s.engineers < 2 ? 'Ən azı 2 mühəndis lazımdır' : null },
    { id: 'marketing', group: 'product', emoji: '📣', title: 'Reklam et', desc: 'Hype və yeni istifadəçilər', cost: money(marketingSpend(s)), locked: s.cash < marketingSpend(s) ? 'Pul çatmır' : null },
    r
      ? { id: 'raise', group: 'money', emoji: '💼', title: `${r.name} cəlb et`, desc: `+${money(r.amount)}, payın ${Math.round(s.equity * 100)}%-dən ${Math.round(s.equity * (1 - r.dilution) * 100)}%-ə düşür`, cost: `${Math.round(r.dilution * 100)}% pay`, locked: raiseReason }
      : { id: 'raise', group: 'money', emoji: '💼', title: 'İnvestisiya', desc: 'Bütün raundlar bağlanıb', cost: '', locked: 'Növbəti addım IPO-dur' },
    { id: 'ipo', group: 'money', emoji: '🔔', title: 'Birjaya çıx', desc: 'Şirkət $1B dəyərə çatanda', cost: 'Qələbə', locked: v < IPO_VALUATION ? `Dəyər hələ ${money(v)}` : null },
    { id: 'wait', group: 'other', emoji: '☕', title: 'Ayı xərcsiz keçir', desc: 'Heç nə almadan bir ay gözlə', cost: 'Pulsuz', locked: null },
  ];
}

function push(s: GameState, msg: string) {
  s.log = [`Ay ${s.month}: ${msg}`, ...s.log].slice(0, 30);
}

export function act(prev: GameState, id: ActionId): GameState {
  const s: GameState = JSON.parse(JSON.stringify(prev)) as GameState;
  if (s.ending || s.event) return prev;
  const info = actions(s).find((a) => a.id === id);
  if (!info || info.locked) return prev;

  const before = { cash: s.cash, users: s.users, quality: s.quality, hype: s.hype };
  switch (id) {
    case 'wait':
      push(s, 'Sakit ay. Komanda bug düzəltdi, sən LinkedIn-də post yazdın.');
      break;
    case 'hire': {
      const n = hireCount(s);
      s.cash -= n * 4_000;
      s.engineers += n;
      push(s, `${n} yeni mühəndis komandaya qoşuldu (cəmi ${s.engineers}).`);
      break;
    }
    case 'gpu': {
      const n = gpuCount(s);
      s.cash -= n * 1_500;
      s.gpus += n;
      push(s, `${n} GPU quraşdırıldı (cəmi ${s.gpus}). Ofis isindi. 🔥`);
      break;
    }
    case 'train': {
      s.cash -= trainCost(s);
      const power = (s.gpus / (s.gpus + 20)) * (s.engineers / (s.engineers + 3));
      const gain = (100 - s.quality) * clamp(power * 0.5, 0.05, 0.25) * (0.8 + rand(s) * 0.4);
      s.quality = clamp(s.quality + gain, 0, 100);
      s.hype = clamp(s.hype + 4, 0, 100);
      push(s, `Yeni model versiyası: keyfiyyət ${s.quality.toFixed(1)} (+${gain.toFixed(1)}).`);
      break;
    }
    case 'ship': {
      const boost = Math.min(0.35, s.engineers * 0.02);
      s.users = Math.round(s.users * (1 + boost * clamp(1 - s.users / tam(s), 0.1, 1))) + 200;
      s.hype = clamp(s.hype + 6, 0, 100);
      push(s, `Yeni funksiya buraxıldı: istifadəçilər +${Math.round(boost * 100)}%.`);
      break;
    }
    case 'marketing': {
      const spend = marketingSpend(s);
      const cac = Math.max(2, 14 - s.quality / 9);
      const gained = Math.round((spend / cac) * clamp(1 - s.users / tam(s), 0.05, 1));
      s.cash -= spend;
      s.users += gained;
      s.hype = clamp(s.hype + 18, 0, 100);
      push(s, `Kampaniya: ${money(spend)} xərcləndi, +${count(gained)} istifadəçi.`);
      break;
    }
    case 'raise': {
      const r = nextRound(s)!;
      s.cash += r.amount;
      s.equity *= 1 - r.dilution;
      s.roundsRaised += 1;
      s.hype = clamp(s.hype + 15, 0, 100);
      push(s, `🎉 ${r.name} bağlandı: +${money(r.amount)}. Payın ${Math.round(s.equity * 100)}%.`);
      break;
    }
    case 'ipo': {
      const v = valuation(s);
      s.ending = {
        id: 'ipo',
        title: 'IPO! Zəng səsi 🔔',
        text: `Ay ${s.month}: şirkət ${money(v)} dəyərlə birjaya çıxdı. Bakıdan çıxan AI unikornu — jurnalistlər səni "Xəzərin Altmanı" adlandırır.`,
        netWorth: v * s.equity,
      };
      return s;
    }
  }
  const after = endMonth(s);
  after.change = {
    cash: after.cash - before.cash,
    users: after.users - before.users,
    quality: after.quality - before.quality,
    hype: after.hype - before.hype,
  };
  return after;
}

// ---------- ayın sonu ----------

function endMonth(s: GameState): GameState {
  // bazar həcmi model keyfiyyəti ilə böyüyür; ona yaxınlaşdıqca artım yavaşıyır
  const saturation = clamp(1 - s.users / tam(s), -0.5, 1);
  const growth = (0.03 + s.hype / 500 + Math.max(0, s.quality - 20) / 800) * saturation - 0.02;
  s.users = Math.max(50, Math.round(s.users * (1 + growth) + s.quality * 15 * saturation));
  const net = revenue(s) - costs(s);
  s.cash += net;
  s.lastNet = net;
  s.hype = clamp(s.hype * 0.88, 0, 100);
  s.history = [...s.history, { cash: s.cash, users: s.users }].slice(-24);

  if (s.cash < 0) {
    s.ending = {
      id: 'bankrupt',
      title: 'Pul bitdi 💸',
      text: `Ay ${s.month}: maaşları ödəyə bilmədin. Serverlər söndü, GPU-lar OLX-da satılır. Növbəti startapda runway-ə diqqət et!`,
      netWorth: 0,
    };
    return s;
  }
  if (s.quality >= 98) {
    const v = valuation(s) * 3;
    s.ending = {
      id: 'agi',
      title: 'AGI 🤖',
      text: `Modelin bir səhər öz board görüşünü təyin etdi. Şirkətin dəyəri ${money(v)}-a sıçradı — amma indi kim kimin üçün işləyir?`,
      netWorth: v * s.equity,
    };
    return s;
  }
  if (s.month >= MAX_MONTHS) {
    s.ending = {
      id: 'zombie',
      title: 'Zombi startap 🧟',
      text: `5 il keçdi. Şirkət yaşayır, amma nə IPO var, nə alıcı. Dəyər: ${money(valuation(s))}.`,
      netWorth: valuation(s) * s.equity * 0.3,
    };
    return s;
  }

  s.month += 1;
  if (s.month > 3 && rand(s) < 0.28) s.event = pickEvent(s);
  return s;
}

// ---------- hadisələr ----------

function pickEvent(s: GameState): GameEvent {
  const v = valuation(s);
  const pool: GameEvent[] = [
    { id: 'viral', title: 'Demo viral oldu 📈', text: 'Sənin demo videon X-də 5 milyon baxış topladı. Serverlər titrəyir.', options: [{ label: `Serverləri genişləndir (${money(s.users * 0.6 + 10_000)})`, key: 'scale' }, { label: 'Gözləmə siyahısı aç', key: 'waitlist' }] },
    { id: 'competitor', title: 'Rəqib açıq model buraxdı', text: 'Böyük bir laboratoriya sənin modelinə bənzər modeli pulsuz paylaşdı.', options: [{ label: 'Diferensiasiya: niş bazara fokuslan', key: 'niche' }, { label: 'Qiyməti endir', key: 'price' }] },
    { id: 'poach', title: 'Big Tech mühəndisləri ovlayır', text: 'Mühəndislərinə 3 qat maaş təklif olunub.', options: [{ label: `Retention bonusu (${money(s.engineers * 15_000)})`, key: 'pay' }, { label: 'Qoy getsinlər', key: 'let' }] },
    { id: 'grant', title: 'İnnovasiya qrantı 🇦🇿', text: 'Yerli innovasiya agentliyi süni intellekt startapları üçün qrant elan etdi.', options: [{ label: 'Müraciət et', key: 'apply' }] },
    { id: 'tweet', title: 'Gecə saat 3-də tvit', text: 'Təsisçi (sən) "AGI-ni gələn rübdə buraxırıq" yazdın. Səhər 40K like var.', options: [{ label: 'Tviti sil', key: 'delete' }, { label: 'Arxasında dur', key: 'keep' }] },
    { id: 'leak', title: 'Prompt-injection skandalı', text: 'Kimsə modelindən daxili sənədləri çıxarmağı bacardı.', options: [{ label: 'Açıq etiraf et və düzəlt', key: 'own' }, { label: 'Susmağı seç', key: 'hide' }] },
    { id: 'credits', title: 'Bulud kreditləri ☁️', text: 'Bulud provayderi startap proqramına qəbul etdi: pulsuz GPU vaxtı.', options: [{ label: 'Qəbul et', key: 'take' }] },
    { id: 'regulation', title: 'AI qanunu yoxlaması', text: 'Regulyatorlar modelinin şəffaflıq hesabatını istəyir.', options: [{ label: `Uyğunluq komandası (${money(40_000 + s.users * 0.05)})`, key: 'comply' }, { label: 'Riskə get', key: 'risk' }] },
  ];
  if (v > 15_000_000) {
    pool.push({ id: 'offer', title: 'Satınalma təklifi 🤝', text: `MegaCorp şirkətini ${money(v * 1.4)}-a almaq istəyir. Sənin payın: ${money(v * 1.4 * s.equity)}.`, options: [{ label: 'Sat və çıx', key: 'sell' }, { label: 'Rədd et — IPO-ya gedirik', key: 'refuse' }] });
  }
  return pool[Math.floor(rand(s) * pool.length)];
}

export function resolveEvent(prev: GameState, key: string): GameState {
  const s: GameState = JSON.parse(JSON.stringify(prev)) as GameState;
  const e = s.event;
  if (!e) return prev;
  const before = { cash: s.cash, users: s.users, quality: s.quality, hype: s.hype };
  s.event = null;
  const coin = rand(s) < 0.5;
  switch (`${e.id}:${key}`) {
    case 'viral:scale': s.cash -= s.users * 0.6 + 10_000; s.users = Math.round(s.users * 1.6); s.hype = clamp(s.hype + 20, 0, 100); push(s, 'Serverlər dözdü, istifadəçilər +60%!'); break;
    case 'viral:waitlist': s.hype = clamp(s.hype + 35, 0, 100); s.users = Math.round(s.users * 1.15); push(s, 'Gözləmə siyahısı hype yaratdı.'); break;
    case 'competitor:niche': s.users = Math.round(s.users * 0.9); s.quality = clamp(s.quality + 3, 0, 100); push(s, 'Niş bazara fokus: bəzi istifadəçilər getdi, amma məhsul kəskinləşdi.'); break;
    case 'competitor:price': s.cash -= Math.max(0, s.cash * 0.12); s.hype = clamp(s.hype + 5, 0, 100); push(s, 'Qiymət endirimi istifadəçiləri saxladı, amma kassanı yüngülləşdirdi.'); break;
    case 'poach:pay': s.cash -= s.engineers * 15_000; push(s, 'Komanda qaldı. Bonuslar ödəndi.'); break;
    case 'poach:let': { const lost = Math.ceil(s.engineers * 0.3); s.engineers -= lost; push(s, `${lost} mühəndis Big Tech-ə getdi.`); break; }
    case 'grant:apply': s.cash += 50_000; push(s, 'Qrant alındı: +$50K.'); break;
    case 'tweet:delete': push(s, 'Tvit silindi. İnternet unutdu (demək olar).'); break;
    case 'tweet:keep': if (coin) { s.hype = clamp(s.hype + 30, 0, 100); push(s, 'İnvestorlar inandı — hype partladı!'); } else { s.hype = clamp(s.hype - 25, 0, 100); push(s, 'Hamı səni lağa qoydu. Hype çökdü.'); } break;
    case 'leak:own': s.hype = clamp(s.hype - 8, 0, 100); s.quality = clamp(s.quality + 2, 0, 100); push(s, 'Şəffaflıq etibar qazandırdı, təhlükəsizlik yaxşılaşdı.'); break;
    case 'leak:hide': if (coin) push(s, 'Heç kim bilmədi... hələlik.'); else { s.hype = clamp(s.hype - 40, 0, 100); s.users = Math.round(s.users * 0.7); push(s, 'Gizlətmə üzə çıxdı: istifadəçilərin 30%-i getdi.'); } break;
    case 'credits:take': s.gpus += 16; push(s, '+16 GPU pulsuz bulud vaxtı ilə.'); break;
    case 'regulation:comply': s.cash -= 40_000 + s.users * 0.05; push(s, 'Hesabat təhvil verildi. Hər şey qaydasındadır.'); break;
    case 'regulation:risk': if (coin) push(s, 'Yoxlama səni keçdi.'); else { const fine = Math.max(30_000, s.cash * 0.25); s.cash -= fine; push(s, `Cərimə: ${money(fine)}.`); } break;
    case 'offer:sell': { const price = valuation(s) * 1.4; s.ending = { id: 'acquired', title: 'Exit! 🤝', text: `MegaCorp şirkəti ${money(price)}-a aldı. Sən indi "Head of AI Vision" vəzifəsindəsən və 4 illik vesting-i gözləyirsən.`, netWorth: price * s.equity }; return s; }
    case 'offer:refuse': s.hype = clamp(s.hype + 10, 0, 100); push(s, 'Təklif rədd edildi. Komanda ruhlandı.'); break;
  }
  const c = s.change ?? { cash: 0, users: 0, quality: 0, hype: 0 };
  s.change = {
    cash: c.cash + s.cash - before.cash,
    users: c.users + s.users - before.users,
    quality: c.quality + s.quality - before.quality,
    hype: c.hype + s.hype - before.hype,
  };
  if (s.cash < 0) {
    s.ending = { id: 'bankrupt', title: 'Pul bitdi 💸', text: 'Hadisədən sonra kassa boşaldı. Startap bağlandı.', netWorth: 0 };
  }
  return s;
}
