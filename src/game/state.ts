import {
  ACHIEVEMENTS,
  ACHIEVEMENT_IDS,
  FOODS,
  FOOD_IDS,
  GAME_SKILL,
  INTERACTIONS,
  INTERACTION_IDS,
  ITEMS,
  ITEM_IDS,
  MAX_TRAITS,
  ACTIVITIES,
  MOODLETS,
  SKILL_IDS,
  TRAITS,
  TREASURES,
  TREASURE_SETS,
  TRICKS,
  rollTreasure,
  setComplete,
  bondTier,
  combineMods,
  isWearable,
  skillLevel,
  stageOf,
  type AchievementId,
  type BondTier,
  type FoodId,
  type InteractionId,
  type ItemId,
  type ItemKind,
  type MoodletId,
  type Mods,
  type SkillId,
  type Slot,
  type Stage,
  type TraitId,
  type WishKind,
  type ActivityId,
  type SetId,
  type TreasureId,
  type TrickId,
} from './content';

export type StatKey = 'hunger' | 'fun' | 'energy' | 'hygiene' | 'social' | 'bladder';
export const STAT_KEYS: readonly StatKey[] = ['hunger', 'fun', 'energy', 'hygiene', 'social', 'bladder'];

export type Fur = 'ginger' | 'gray' | 'black' | 'white' | 'calico' | 'siamese' | 'tuxedo' | 'cream';
export const FURS: readonly Fur[] = ['ginger', 'gray', 'black', 'white', 'calico', 'siamese', 'tuxedo', 'cream'];

export type EyeColor = 'green' | 'blue' | 'amber' | 'odd';
export const EYE_COLORS: readonly EyeColor[] = ['green', 'blue', 'amber', 'odd'];

export type Sex = 'boy' | 'girl';

export type GameId = 'mouseHunt' | 'fishRain' | 'memory';
export const GAME_IDS: readonly GameId[] = ['mouseHunt', 'fishRain', 'memory'];

/** The emotion shown on the cat's face. */
export type Mood =
  | 'sleeping'
  | 'grumpy'
  | 'hungry'
  | 'dirty'
  | 'tired'
  | 'sad'
  | 'excited'
  | 'bored'
  | 'loving'
  | 'happy'
  | 'content';

/** Overall wellbeing, like a mood meter: needs plus active moodlets. */
export type MoodLevel = 'miserable' | 'unhappy' | 'fine' | 'happy' | 'joyful' | 'ecstatic';
export const MOOD_LEVELS: readonly MoodLevel[] = ['miserable', 'unhappy', 'fine', 'happy', 'joyful', 'ecstatic'];

export interface Feelings {
  annoyance: number;
  excitement: number;
  boredom: number;
  /** How much attention the cat has had recently. Over its tolerance it hisses. */
  petMeter: number;
}

export interface ActiveMoodlet {
  id: MoodletId;
  until: number;
}

export interface Wish {
  id: number;
  kind: WishKind;
  target?: string;
  n?: number;
  until: number;
  reward: number;
}

export interface Cat {
  name: string;
  sex: Sex;
  fur: Fur;
  eyes: EyeColor;
  traits: TraitId[];
  favoriteFood: FoodId;
  favoriteKnown: boolean;
  hunger: number;
  fun: number;
  energy: number;
  hygiene: number;
  social: number;
  bladder: number;
  bond: number;
  feelings: Feelings;
  moodlets: ActiveMoodlet[];
  skills: Record<SkillId, number>;
  xp: number;
  level: number;
  adoptedAt: number;
  asleep: boolean;
  outfit: Record<Slot, ItemId | null>;
}

export interface Counters {
  fed: number;
  petted: number;
  washed: number;
  hissed: number;
  gifts: number;
  miceCaught: number;
  fishCaught: number;
  pairsFound: number;
  memoryWins: number;
  gamesPlayed: number;
  wishes: number;
  interactions: number;
  treasures: number;
  photos: number;
  tricks: number;
}

export type DiaryKind =
  | 'adopt'
  | 'levelUp'
  | 'achievement'
  | 'bond'
  | 'gift'
  | 'best'
  | 'favorite'
  | 'hiss'
  | 'grewUp'
  | 'skill'
  | 'box'
  | 'bird'
  | 'accident'
  | 'treasure'
  | 'set'
  | 'trick';

export interface DiaryEntry {
  at: number;
  kind: DiaryKind;
  data: Record<string, string | number>;
}

export interface Room {
  wallpaper: ItemId;
  furniture: ItemId[];
  /** Uses since the litter box was last cleaned. */
  litter: number;
  puddle: boolean;
  /** A delivery box sits in the room until this time. */
  boxUntil: number;
}

export interface GameState {
  version: 4;
  cat: Cat | null;
  coins: number;
  owned: ItemId[];
  room: Room;
  achievements: AchievementId[];
  counters: Counters;
  plays: Record<GameId, number>;
  best: Record<GameId, number>;
  daily: { day: string; streak: number };
  diary: DiaryEntry[];
  wishes: Wish[];
  nextWishAt: number;
  wishSeq: number;
  collection: Partial<Record<TreasureId, number>>;
  album: Partial<Record<Mood, number>>;
  tricks: Partial<Record<TrickId, number>>;
  lastTick: number;
}

export type DeniedReason =
  | 'asleep'
  | 'noCoins'
  | 'full'
  | 'tooTired'
  | 'notSleepy'
  | 'noCat'
  | 'notOwned'
  | 'alreadyOwned'
  | 'locked'
  | 'grumpy'
  | 'clean'
  | 'again'
  | 'notLearned';

export type GameEvent =
  | { type: 'levelUp'; level: number; coins: number }
  | { type: 'achievement'; id: AchievementId; reward: number }
  | { type: 'denied'; reason: DeniedReason }
  | { type: 'wokeUp' }
  | { type: 'hiss' }
  | { type: 'scratch' }
  | { type: 'purr' }
  | { type: 'interact'; id: InteractionId }
  | { type: 'favorite'; food: FoodId; first: boolean }
  | { type: 'gift'; coins: number }
  | { type: 'bond'; tier: BondTier }
  | { type: 'newBest'; game: GameId; score: number }
  | { type: 'daily'; streak: number; coins: number }
  | { type: 'moodlet'; id: MoodletId }
  | { type: 'wish'; wish: Wish }
  | { type: 'wishGranted'; wish: Wish }
  | { type: 'skill'; skill: SkillId; level: number }
  | { type: 'grewUp'; stage: Stage }
  | { type: 'litter' }
  | { type: 'accident' }
  | { type: 'bird' }
  | { type: 'box' }
  | { type: 'treasure'; id: TreasureId; isNew: boolean }
  | { type: 'setComplete'; set: SetId; reward: number }
  | { type: 'photo'; mood: Mood; isNew: boolean }
  | { type: 'trickPractice'; trick: TrickId; progress: number; success: boolean }
  | { type: 'trickLearned'; trick: TrickId }
  | { type: 'trick'; trick: TrickId; coins: number }
  | { type: 'activity'; id: ActivityId };

export interface ActionResult {
  state: GameState;
  events: GameEvent[];
}

export type Rng = () => number;

export const DECAY_PER_MIN: Record<StatKey, number> = {
  hunger: 0.5,
  fun: 0.4,
  energy: 0.3,
  hygiene: 0.25,
  social: 0.35,
  bladder: 0.6,
};
export const FEELING_FADE_PER_MIN = { annoyance: 8, excitement: 10, petMeter: 30 };
export const BOREDOM_PER_MIN = 1;
export const SLEEP_ENERGY_PER_MIN = 5;
export const MAX_CATCH_UP_MIN = 12 * 60;
export const GAME_ENERGY_COST = 12;
export const STARTING_COINS = 30;
export const PET_METER_STEP = 12;
export const PET_TOLERANCE = 60;
export const GIFT_CHANCE_PER_MIN = 0.02;
export const EVENT_CHANCE_PER_MIN = 0.03;
export const TREASURE_CHANCE_PER_MIN = 0.015;
export const LITTER_FULL = 5;
export const MAX_WISHES = 3;
export const DIARY_LIMIT = 80;
const MIN = 60_000;

type Draft = GameState & { cat: Cat };

export const clamp = (v: number, min = 0, max = 100): number => Math.min(max, Math.max(min, v));

export const xpToNext = (level: number): number => 40 + (level - 1) * 30;

export const dayKey = (now: number): string => {
  const d = new Date(now);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export function createInitialState(now: number): GameState {
  return {
    version: 4,
    cat: null,
    coins: STARTING_COINS,
    owned: [],
    room: { wallpaper: 'cozy', furniture: [], litter: 0, puddle: false, boxUntil: 0 },
    achievements: [],
    counters: {
      fed: 0,
      petted: 0,
      washed: 0,
      hissed: 0,
      gifts: 0,
      miceCaught: 0,
      fishCaught: 0,
      pairsFound: 0,
      memoryWins: 0,
      gamesPlayed: 0,
      wishes: 0,
      interactions: 0,
      treasures: 0,
      photos: 0,
      tricks: 0,
    },
    plays: { mouseHunt: 0, fishRain: 0, memory: 0 },
    best: { mouseHunt: 0, fishRain: 0, memory: 0 },
    daily: { day: '', streak: 0 },
    diary: [],
    wishes: [],
    nextWishAt: now + MIN,
    wishSeq: 0,
    collection: {},
    album: {},
    tricks: {},
    lastTick: now,
  };
}

export interface AdoptOptions {
  name: string;
  sex: Sex;
  fur: Fur;
  eyes: EyeColor;
  traits: TraitId[];
}

export function newCat(opts: AdoptOptions, now: number, rng: Rng = Math.random): Cat {
  const traits = [...new Set(opts.traits)].filter((id) => id in TRAITS).slice(0, MAX_TRAITS);
  return {
    name: opts.name.trim().slice(0, 16) || 'Kitty',
    sex: opts.sex,
    fur: opts.fur,
    eyes: opts.eyes,
    traits,
    favoriteFood: FOOD_IDS[Math.floor(rng() * FOOD_IDS.length)] ?? 'fish',
    favoriteKnown: false,
    hunger: 75,
    fun: 80,
    energy: 85,
    hygiene: 90,
    social: 70,
    bladder: 90,
    bond: 10,
    feelings: { annoyance: 0, excitement: 30, boredom: 0, petMeter: 0 },
    moodlets: [],
    skills: { hunting: 0, agility: 0, smarts: 0, charm: 0 },
    xp: 0,
    level: 1,
    adoptedAt: now,
    asleep: false,
    outfit: { head: null, face: null, neck: null },
  };
}

export function adopt(state: GameState, opts: AdoptOptions, now: number, rng: Rng = Math.random): GameState {
  const next = createInitialState(now);
  next.coins = Math.max(state.coins, STARTING_COINS);
  next.cat = newCat(opts, now, rng);
  next.diary.push({ at: now, kind: 'adopt', data: { name: next.cat.name } });
  return next;
}

export function modsOf(state: GameState): Mods {
  const patches = [
    ...(state.cat?.traits ?? []).map((id) => TRAITS[id].mods),
    ...state.room.furniture.map((id) => ITEMS[id].mods ?? {}),
  ];
  return combineMods(patches);
}

export function moodOf(cat: Cat): Mood {
  const f = cat.feelings;
  if (cat.asleep) return 'sleeping';
  if (f.annoyance >= 50) return 'grumpy';
  if (cat.hunger < 25) return 'hungry';
  if (cat.hygiene < (cat.traits.includes('neat') ? 40 : 25)) return 'dirty';
  if (cat.energy < 20) return 'tired';
  if (cat.fun < 35 || cat.social < 20) return 'sad';
  if (f.excitement >= 50) return 'excited';
  if (f.boredom >= 60) return 'bored';
  const avg = (cat.hunger + cat.fun + cat.energy + cat.hygiene) / 4;
  if (avg >= 70 && cat.fun >= 60) return cat.bond >= 55 ? 'loving' : 'happy';
  return 'content';
}

export interface MoodletView {
  id: MoodletId;
  value: number;
  until: number | null;
}

/** Timed moodlets plus ones derived from the current situation. */
export function moodletsOf(state: GameState, now: number): MoodletView[] {
  const cat = state.cat;
  if (!cat) return [];
  const list: MoodletView[] = cat.moodlets
    .filter((m) => m.until > now)
    .map((m) => ({ id: m.id, value: MOODLETS[m.id].value, until: m.until }));
  const derived = (id: MoodletId, on: boolean): void => {
    if (on) list.push({ id, value: MOODLETS[id].value, until: null });
  };
  derived('starving', cat.hunger < 15);
  derived('exhausted', cat.energy < 12);
  derived('filthy', cat.hygiene < 15);
  derived('lonely', cat.social < 20);
  derived('bored', cat.feelings.boredom >= 70);
  derived('mustGo', cat.bladder < 25);
  derived('smellyLitter', state.room.litter >= 3);
  derived('cozyHome', state.room.furniture.length >= 4);
  derived('soulmate', cat.bond >= 85);
  return list.sort((a, b) => b.value - a.value);
}

export function moodScore(state: GameState, now: number): number {
  const cat = state.cat;
  if (!cat) return 0;
  const avg = STAT_KEYS.reduce((sum, k) => sum + cat[k], 0) / STAT_KEYS.length;
  const moodlets = moodletsOf(state, now).reduce((sum, m) => sum + m.value, 0);
  return clamp((avg - 50) * 1.4 + moodlets, -100, 100);
}

export function moodLevel(score: number): MoodLevel {
  if (score < -35) return 'miserable';
  if (score < -10) return 'unhappy';
  if (score < 15) return 'fine';
  if (score < 40) return 'happy';
  if (score < 65) return 'joyful';
  return 'ecstatic';
}

/** Mood speeds up or slows down learning, just like in life. */
export const moodXpFactor = (level: MoodLevel): number => 0.5 + MOOD_LEVELS.indexOf(level) * 0.2;

export const stage = (cat: Cat): Stage => stageOf(cat.level);

export const isOwned = (state: GameState, id: ItemId): boolean =>
  (ITEMS[id].price === 0 && !ITEMS[id].unlock) || state.owned.includes(id);

function diary(s: GameState, kind: DiaryKind, data: DiaryEntry['data'], at: number): void {
  s.diary.push({ at, kind, data });
  if (s.diary.length > DIARY_LIMIT) s.diary.splice(0, s.diary.length - DIARY_LIMIT);
}

function addMoodlet(s: Draft, events: GameEvent[], id: MoodletId, now: number): void {
  const minutes = (MOODLETS[id] as { minutes?: number }).minutes ?? 0;
  s.cat.moodlets = s.cat.moodlets.filter((m) => m.id !== id && m.until > now);
  s.cat.moodlets.push({ id, until: now + minutes * MIN });
  events.push({ type: 'moodlet', id });
}

/** The cat found something. Duplicates count; a completed set unlocks its decor. */
function findTreasure(s: Draft, events: GameEvent[], rng: Rng, now: number): void {
  const id = rollTreasure(rng);
  const isNew = !(s.collection[id] ?? 0);
  const set = TREASURES[id].set;
  const wasComplete = setComplete(s, set);
  s.collection[id] = (s.collection[id] ?? 0) + 1;
  s.counters.treasures += 1;
  events.push({ type: 'treasure', id, isNew });
  if (isNew) {
    addMoodlet(s, events, 'treasure', now);
    diary(s, 'treasure', { id }, now);
  } else s.coins += 3;
  if (!wasComplete && setComplete(s, set)) {
    const { reward, decor } = TREASURE_SETS[set];
    s.coins += reward;
    if (!s.owned.includes(decor)) s.owned.push(decor);
    if (!s.room.furniture.includes(decor)) s.room.furniture.push(decor);
    events.push({ type: 'setComplete', set, reward });
    diary(s, 'set', { set }, now);
  }
}

function addXp(s: Draft, events: GameEvent[], amount: number, now: number): void {
  const before = stageOf(s.cat.level);
  s.cat.xp += amount * modsOf(s).xp * moodXpFactor(moodLevel(moodScore(s, now)));
  while (s.cat.xp >= xpToNext(s.cat.level)) {
    s.cat.xp -= xpToNext(s.cat.level);
    s.cat.level += 1;
    const coins = 10 * s.cat.level;
    s.coins += coins;
    events.push({ type: 'levelUp', level: s.cat.level, coins });
    diary(s, 'levelUp', { level: s.cat.level }, now);
  }
  const after = stageOf(s.cat.level);
  if (after !== before) {
    events.push({ type: 'grewUp', stage: after });
    diary(s, 'grewUp', { stage: after }, now);
  }
}

function addSkill(s: Draft, events: GameEvent[], skill: SkillId, amount: number, now: number): void {
  const before = skillLevel(s.cat.skills[skill]);
  s.cat.skills[skill] += amount;
  const after = skillLevel(s.cat.skills[skill]);
  if (after > before) {
    events.push({ type: 'skill', skill, level: after });
    diary(s, 'skill', { skill, level: after }, now);
  }
}

function addBond(s: Draft, events: GameEvent[], amount: number, now: number): void {
  const before = bondTier(s.cat.bond);
  s.cat.bond = clamp(s.cat.bond + (amount > 0 ? amount * modsOf(s).bond : amount));
  const after = bondTier(s.cat.bond);
  if (after !== before && amount > 0) {
    events.push({ type: 'bond', tier: after });
    diary(s, 'bond', { tier: after }, now);
  }
}

function checkAchievements(s: GameState, events: GameEvent[], now: number): void {
  for (const id of ACHIEVEMENT_IDS) {
    if (s.achievements.includes(id)) continue;
    const a = ACHIEVEMENTS[id];
    if (a.check(s)) {
      s.achievements.push(id);
      s.coins += a.reward;
      events.push({ type: 'achievement', id, reward: a.reward });
      diary(s, 'achievement', { id }, now);
    }
  }
}

// ---------- Wishes ----------

export interface WishTrigger {
  kind: WishKind;
  target?: string;
  n?: number;
}

function grantWishes(s: Draft, events: GameEvent[], trigger: WishTrigger, now: number): void {
  const hit = s.wishes.find(
    (w) =>
      w.kind === trigger.kind &&
      (w.target === undefined || w.target === trigger.target) &&
      (w.n === undefined || (trigger.n ?? 0) >= w.n),
  );
  if (!hit) return;
  s.wishes = s.wishes.filter((w) => w !== hit);
  s.coins += hit.reward;
  s.counters.wishes += 1;
  s.cat.fun = clamp(s.cat.fun + 10);
  addMoodlet(s, events, 'wishGranted', now);
  events.push({ type: 'wishGranted', wish: hit });
  addXp(s, events, 8, now);
}

export function makeWish(state: GameState, now: number, rng: Rng): Omit<Wish, 'id'> | null {
  const cat = state.cat;
  if (!cat) return null;
  const pool: WishKind[] = ['eat', 'play', 'score', 'interact', 'buy', 'nap', 'clean'];
  for (const t of cat.traits) pool.push(...(TRAITS[t].wishes ?? []));
  if (cat.hunger < 50) pool.push('eat', 'eat');
  if (cat.fun < 50) pool.push('play', 'play');
  if (cat.social < 50) pool.push('interact', 'interact');
  if (cat.energy < 40) pool.push('nap', 'nap');
  for (let attempt = 0; attempt < 12; attempt++) {
    const kind = pool[Math.floor(rng() * pool.length)];
    const wish = buildWish(state, kind, rng);
    if (!wish) continue;
    const dupe = state.wishes.some((w) => w.kind === wish.kind && w.target === wish.target);
    if (dupe) continue;
    const reward = 15 + Math.floor(rng() * 15) + cat.level * 3;
    return { ...wish, reward, until: now + (45 + Math.floor(rng() * 45)) * MIN };
  }
  return null;
}

function buildWish(state: GameState, kind: WishKind, rng: Rng): WishTrigger | null {
  const cat = state.cat!;
  const pick = <T>(list: readonly T[]): T | undefined => list[Math.floor(rng() * list.length)];
  switch (kind) {
    case 'eat': {
      const foods = FOOD_IDS.filter((f) => FOODS[f].level <= cat.level && f !== 'kibble');
      return foods.length ? { kind, target: pick(foods) } : null;
    }
    case 'play':
      return { kind, target: pick(GAME_IDS) };
    case 'score': {
      const game = pick(GAME_IDS)!;
      const base = Math.max(8, Math.round(state.best[game] * 0.8));
      return { kind, target: game, n: base };
    }
    case 'interact':
      return { kind, target: pick(INTERACTION_IDS) };
    case 'buy': {
      const kinds: ItemKind[] = ['head', 'face', 'neck', 'furniture', 'wallpaper'];
      const available = kinds.filter((k) =>
        ITEM_IDS.some((id) => ITEMS[id].kind === k && !isOwned(state, id) && ITEMS[id].level <= cat.level),
      );
      return available.length ? { kind, target: pick(available) } : null;
    }
    case 'nap':
      return cat.energy < 80 ? { kind } : null;
    case 'clean':
      return state.room.litter > 0 || state.room.puddle || cat.hygiene < 80 ? { kind } : null;
  }
}

// ---------- Core ----------

function act(
  state: GameState,
  now: number,
  fn: (s: Draft, events: GameEvent[]) => DeniedReason | void,
): ActionResult {
  if (!state.cat) return { state, events: [{ type: 'denied', reason: 'noCat' }] };
  const draft = structuredClone(state) as Draft;
  const events: GameEvent[] = [];
  const denied = fn(draft, events);
  if (denied) return { state, events: [{ type: 'denied', reason: denied }] };
  checkAchievements(draft, events, now);
  return { state: draft, events };
}

export function tick(state: GameState, now: number, rng: Rng = Math.random): ActionResult {
  if (!state.cat) return { state: { ...state, lastTick: now }, events: [] };
  const minutes = Math.min(Math.max(0, (now - state.lastTick) / MIN), MAX_CATCH_UP_MIN);
  const draft = structuredClone(state) as Draft;
  const events: GameEvent[] = [];
  const cat = draft.cat;
  const f = cat.feelings;
  const mods = modsOf(draft);
  const slow = cat.asleep ? 0.5 : 1;
  const neglected = cat.hunger < 25 || cat.hygiene < 25 ? 2 : 1;
  const smelly = draft.room.litter >= 3 ? 1.5 : 1;
  const decay = (k: StatKey): number => DECAY_PER_MIN[k] * mods.decay[k] * minutes * slow;

  cat.hunger = clamp(cat.hunger - decay('hunger'));
  cat.hygiene = clamp(cat.hygiene - decay('hygiene') * smelly);
  cat.fun = clamp(cat.fun - decay('fun') * neglected);
  cat.social = clamp(cat.social - decay('social'));
  cat.bladder = clamp(cat.bladder - decay('bladder'));

  f.annoyance = clamp(f.annoyance - FEELING_FADE_PER_MIN.annoyance * minutes);
  f.excitement = clamp(f.excitement - FEELING_FADE_PER_MIN.excitement * minutes);
  f.petMeter = clamp(f.petMeter - FEELING_FADE_PER_MIN.petMeter * minutes);
  if (!cat.asleep) f.boredom = clamp(f.boredom + BOREDOM_PER_MIN * mods.boredom * minutes);
  if (cat.fun < 30 || cat.social < 15) cat.bond = clamp(cat.bond - 0.1 * minutes);
  cat.moodlets = cat.moodlets.filter((m) => m.until > now);

  if (cat.asleep) {
    cat.energy = clamp(cat.energy + SLEEP_ENERGY_PER_MIN * mods.sleepRate * minutes);
    if (cat.energy >= 100) {
      cat.asleep = false;
      events.push({ type: 'wokeUp' });
      addMoodlet(draft, events, 'wellRested', now);
    }
  } else {
    cat.energy = clamp(cat.energy - decay('energy'));
  }

  // Autonomy: the cat goes to the litter box on its own. If it's full… oops.
  if (cat.bladder < 18 && (!cat.asleep || cat.bladder < 4)) {
    cat.bladder = 100;
    if (draft.room.litter >= LITTER_FULL) {
      draft.room.puddle = true;
      cat.hygiene = clamp(cat.hygiene - 10);
      addMoodlet(draft, events, 'accident', now);
      events.push({ type: 'accident' });
      diary(draft, 'accident', {}, now);
    } else {
      draft.room.litter += 1;
      events.push({ type: 'litter' });
    }
  }

  if (!cat.asleep && minutes > 0) {
    // A cat that loves you brings presents now and then.
    if (cat.bond >= 55 && cat.fun >= 60 && rng() < 1 - (1 - GIFT_CHANCE_PER_MIN) ** minutes) {
      const coins = 5 + Math.floor(rng() * 11);
      draft.coins += coins;
      draft.counters.gifts += 1;
      events.push({ type: 'gift', coins });
      diary(draft, 'gift', { coins }, now);
      findTreasure(draft, events, rng, now);
    }
    // Life happens: a bird at the window, a delivery box.
    if (rng() < 1 - (1 - EVENT_CHANCE_PER_MIN) ** minutes) {
      if (rng() < 0.5 || draft.room.boxUntil > now) {
        cat.fun = clamp(cat.fun + 8);
        f.excitement = clamp(f.excitement + 40);
        addMoodlet(draft, events, 'birdWatch', now);
        events.push({ type: 'bird' });
        diary(draft, 'bird', {}, now);
      } else {
        draft.room.boxUntil = now + 90 * MIN;
        cat.fun = clamp(cat.fun + 12);
        addMoodlet(draft, events, 'boxFort', now);
        events.push({ type: 'box' });
        diary(draft, 'box', {}, now);
        findTreasure(draft, events, rng, now);
      }
    }
    // Curious paws: sometimes the cat digs something up on its own.
    if (cat.fun >= 30 && rng() < 1 - (1 - TREASURE_CHANCE_PER_MIN * (cat.traits.includes('curious') ? 1.6 : 1)) ** minutes) {
      findTreasure(draft, events, rng, now);
    }
  }

  // Wishes come and go.
  draft.wishes = draft.wishes.filter((w) => w.until > now);
  if (draft.wishes.length < MAX_WISHES && now >= draft.nextWishAt) {
    const wish = makeWish(draft, now, rng);
    if (wish) {
      const full: Wish = { ...wish, id: ++draft.wishSeq };
      draft.wishes.push(full);
      events.push({ type: 'wish', wish: full });
    }
    draft.nextWishAt = now + (3 + Math.floor(rng() * 5)) * MIN;
  }

  draft.lastTick = now;
  checkAchievements(draft, events, now);
  return { state: draft, events };
}

export function feed(state: GameState, foodId: FoodId, now: number): ActionResult {
  return act(state, now, (s, events) => {
    const food = FOODS[foodId];
    if (s.cat.asleep) return 'asleep';
    if (s.cat.level < food.level) return 'locked';
    if (s.cat.hunger >= 95) return 'full';
    if (s.coins < food.price) return 'noCoins';
    const mods = modsOf(s);
    const favorite = foodId === s.cat.favoriteFood;
    s.coins -= food.price;
    s.cat.hunger = clamp(s.cat.hunger + food.hunger);
    s.cat.energy = clamp(s.cat.energy + food.energy);
    s.cat.fun = clamp(s.cat.fun + food.fun * mods.foodJoy * (favorite ? 2 : 1));
    s.cat.bladder = clamp(s.cat.bladder - 6);
    if (foodId === 'catnip') {
      s.cat.feelings.excitement = clamp(s.cat.feelings.excitement + 80);
      addMoodlet(s, events, 'catnip', now);
    }
    s.counters.fed += 1;
    if (favorite) {
      const first = !s.cat.favoriteKnown;
      s.cat.favoriteKnown = true;
      s.cat.feelings.excitement = clamp(s.cat.feelings.excitement + 40);
      addMoodlet(s, events, 'favoriteMeal', now);
      events.push({ type: 'favorite', food: foodId, first });
      if (first) diary(s, 'favorite', { food: foodId }, now);
    } else if (s.cat.hunger >= 90) addMoodlet(s, events, 'wellFed', now);
    addBond(s, events, favorite ? 2 : 1, now);
    addXp(s, events, 4, now);
    grantWishes(s, events, { kind: 'eat', target: foodId }, now);
  });
}

/** Attention check shared by petting and interactions. Returns true if the cat hissed. */
function overload(s: Draft, events: GameEvent[], step: number, now: number): boolean {
  const cat = s.cat;
  cat.feelings.petMeter = clamp(cat.feelings.petMeter + step);
  if (cat.feelings.annoyance >= 50 || cat.feelings.petMeter > PET_TOLERANCE * modsOf(s).petTolerance) {
    cat.feelings.annoyance = clamp(Math.max(cat.feelings.annoyance + 25, 60));
    cat.fun = clamp(cat.fun - 3);
    s.counters.hissed += 1;
    addMoodlet(s, events, 'overpetted', now);
    events.push({ type: 'hiss' });
    if (s.counters.hissed === 1) diary(s, 'hiss', {}, now);
    return true;
  }
  return false;
}

export function pet(state: GameState, now: number): ActionResult {
  return act(state, now, (s, events) => {
    const cat = s.cat;
    s.counters.petted += 1;
    if (cat.asleep) {
      cat.fun = clamp(cat.fun + 1);
      events.push({ type: 'purr' });
      return;
    }
    if (overload(s, events, PET_METER_STEP, now)) return;
    const mods = modsOf(s);
    cat.fun = clamp(cat.fun + 4 * mods.petJoy);
    cat.social = clamp(cat.social + 3 * mods.petJoy);
    cat.feelings.boredom = clamp(cat.feelings.boredom - 3);
    events.push({ type: 'purr' });
    addBond(s, events, 0.4, now);
    if (s.counters.petted % 3 === 0) addSkill(s, events, 'charm', 1, now);
    if (s.counters.petted % 5 === 0) addXp(s, events, 1, now);
  });
}

export function interact(state: GameState, id: InteractionId, now: number, rng: Rng = Math.random): ActionResult {
  return act(state, now, (s, events) => {
    const cat = s.cat;
    const it = INTERACTIONS[id] as (typeof INTERACTIONS)[InteractionId] & { price?: number; needEnergy?: number };
    if (cat.asleep) return 'asleep';
    if (it.price && s.coins < it.price) return 'noCoins';
    if (it.needEnergy && cat.energy < it.needEnergy) return 'tooTired';
    if (it.price) s.coins -= it.price;
    s.counters.interactions += 1;
    if (it.meter && overload(s, events, it.meter, now)) return;
    if (id === 'bellyRub') {
      const chance =
        0.35 +
        (cat.traits.includes('cuddly') ? 0.4 : 0) -
        (cat.traits.includes('sassy') ? 0.25 : 0) +
        cat.bond / 200;
      if (rng() >= chance) {
        cat.feelings.annoyance = clamp(cat.feelings.annoyance + 55);
        cat.social = clamp(cat.social + 2);
        addMoodlet(s, events, 'betrayed', now);
        events.push({ type: 'scratch' });
        return;
      }
      addMoodlet(s, events, 'bellyRub', now);
    }
    const mods = modsOf(s);
    for (const [k, v] of Object.entries(it.effects) as [StatKey, number][]) {
      const boost = v > 0 && (k === 'fun' || k === 'social') ? mods.petJoy : 1;
      cat[k] = clamp(cat[k] + v * boost);
    }
    if (id === 'yarn') cat.feelings.boredom = clamp(cat.feelings.boredom - 30);
    if (id === 'laser') {
      cat.feelings.boredom = clamp(cat.feelings.boredom - 20);
      cat.feelings.excitement = clamp(cat.feelings.excitement + 25);
      if (!cat.moodlets.some((m) => m.id === 'redDot' && m.until > now)) addMoodlet(s, events, 'redDot', now);
    }
    events.push({ type: 'interact', id });
    addBond(s, events, it.bond, now);
    addSkill(s, events, 'charm', 2, now);
    addXp(s, events, 2, now);
    grantWishes(s, events, { kind: 'interact', target: id }, now);
  });
}

export function wash(state: GameState, now: number): ActionResult {
  return act(state, now, (s, events) => {
    if (s.cat.asleep) return 'asleep';
    const penalty = modsOf(s).washPenalty;
    s.cat.hygiene = clamp(s.cat.hygiene + 50);
    s.cat.fun = clamp(s.cat.fun - 8 * penalty);
    s.cat.feelings.annoyance = clamp(s.cat.feelings.annoyance + 30 * penalty);
    s.counters.washed += 1;
    addMoodlet(s, events, s.cat.traits.includes('neat') ? 'squeaky' : 'wetFur', now);
    addXp(s, events, 3, now);
    grantWishes(s, events, { kind: 'clean' }, now);
  });
}

export function cleanLitter(state: GameState, now: number): ActionResult {
  return act(state, now, (s, events) => {
    if (s.room.litter === 0 && !s.room.puddle) return 'clean';
    s.room.litter = 0;
    s.room.puddle = false;
    addXp(s, events, 2, now);
    grantWishes(s, events, { kind: 'clean' }, now);
  });
}

export function toggleSleep(state: GameState, now: number): ActionResult {
  return act(state, now, (s, events) => {
    if (s.cat.asleep) {
      s.cat.asleep = false;
      return;
    }
    if (s.cat.energy > 80) return 'notSleepy';
    s.cat.asleep = true;
    grantWishes(s, events, { kind: 'nap' }, now);
  });
}

export function canPlay(state: GameState): DeniedReason | null {
  if (!state.cat) return 'noCat';
  if (state.cat.asleep) return 'asleep';
  if (state.cat.feelings.annoyance >= 70) return 'grumpy';
  if (state.cat.energy < GAME_ENERGY_COST) return 'tooTired';
  return null;
}

export interface GameResult {
  score: number;
  caught: number;
  won?: boolean;
}

/** Coins paid for a game: the score plus 5% per level of the matching skill. */
export const gameCoins = (cat: Cat, game: GameId, score: number): number =>
  Math.round(Math.max(0, Math.floor(score)) * (1 + skillLevel(cat.skills[GAME_SKILL[game]]) * 0.05));

export function finishGame(state: GameState, game: GameId, result: GameResult, now: number, rng: Rng = Math.random): ActionResult {
  return act(state, now, (s, events) => {
    const score = Math.max(0, Math.floor(result.score));
    const mods = modsOf(s);
    s.cat.energy = clamp(s.cat.energy - GAME_ENERGY_COST);
    s.cat.fun = clamp(s.cat.fun + Math.min(25, 8 + score) * mods.gameJoy);
    s.cat.social = clamp(s.cat.social + 8);
    s.cat.feelings.excitement = clamp(s.cat.feelings.excitement + 50);
    s.cat.feelings.boredom = 0;
    s.coins += gameCoins(s.cat, game, score);
    s.counters.gamesPlayed += 1;
    s.plays[game] += 1;
    const caught = Math.max(0, Math.floor(result.caught));
    if (game === 'mouseHunt') s.counters.miceCaught += caught;
    else if (game === 'fishRain') s.counters.fishCaught += caught;
    else {
      s.counters.pairsFound += caught;
      if (result.won) s.counters.memoryWins += 1;
    }
    if (score > s.best[game]) {
      if (s.best[game] > 0) {
        events.push({ type: 'newBest', game, score });
        diary(s, 'best', { game, score }, now);
        addMoodlet(s, events, 'champion', now);
      }
      s.best[game] = score;
    } else if (result.won) addMoodlet(s, events, 'champion', now);
    addSkill(s, events, GAME_SKILL[game], 3 + Math.floor(score / 2), now);
    addBond(s, events, 2, now);
    addXp(s, events, 5 + score, now);
    grantWishes(s, events, { kind: 'play', target: game }, now);
    grantWishes(s, events, { kind: 'score', target: game, n: score }, now);
    if (score >= 15 && rng() < 0.3) findTreasure(s, events, rng, now);
  });
}

export function buy(state: GameState, id: ItemId, now: number): ActionResult {
  return act(state, now, (s, events) => {
    const item = ITEMS[id];
    if (isOwned(s, id)) return 'alreadyOwned';
    if (item.unlock || s.cat.level < item.level) return 'locked';
    if (s.coins < item.price) return 'noCoins';
    s.coins -= item.price;
    s.owned.push(id);
    applyItem(s, id);
    if (isWearable(id)) addMoodlet(s, events, 'newLook', now);
    grantWishes(s, events, { kind: 'buy', target: item.kind }, now);
  });
}

/** Wear/take off clothes, hang wallpaper, place/remove furniture. */
export function useItem(state: GameState, id: ItemId, now: number): ActionResult {
  return act(state, now, (s) => {
    if (!isOwned(s, id)) return 'notOwned';
    const kind = ITEMS[id].kind;
    if (kind === 'wallpaper') s.room.wallpaper = id;
    else if (kind === 'furniture') {
      const i = s.room.furniture.indexOf(id);
      if (i >= 0) s.room.furniture.splice(i, 1);
      else s.room.furniture.push(id);
    } else {
      s.cat.outfit[kind] = s.cat.outfit[kind] === id ? null : id;
    }
  });
}

function applyItem(s: Draft, id: ItemId): void {
  const kind = ITEMS[id].kind;
  if (kind === 'wallpaper') s.room.wallpaper = id;
  else if (kind === 'furniture') {
    if (!s.room.furniture.includes(id)) s.room.furniture.push(id);
  } else s.cat.outfit[kind] = id;
}

export const isInUse = (state: GameState, id: ItemId): boolean => {
  const kind = ITEMS[id].kind;
  if (kind === 'wallpaper') return state.room.wallpaper === id;
  if (kind === 'furniture') return state.room.furniture.includes(id);
  return state.cat?.outfit[kind] === id;
};

/** Snap a photo. Each mood you catch on camera fills a page of the album. */
export function takePhoto(state: GameState, now: number): ActionResult {
  return act(state, now, (s, events) => {
    const mood = moodOf(s.cat);
    const isNew = !s.album[mood];
    s.album[mood] = now;
    s.counters.photos += 1;
    events.push({ type: 'photo', mood, isNew });
    if (isNew) addXp(s, events, 6, now);
  });
}

export const trickLearned = (state: GameState, id: TrickId): boolean => (state.tricks[id] ?? 0) >= 100;

export function practiceTrick(state: GameState, id: TrickId, now: number, rng: Rng = Math.random): ActionResult {
  return act(state, now, (s, events) => {
    const trick = TRICKS[id];
    if (s.cat.asleep) return 'asleep';
    if (s.cat.level < trick.level) return 'locked';
    if (s.cat.energy < 6) return 'tooTired';
    if (s.cat.feelings.annoyance >= 50) return 'grumpy';
    if (trickLearned(s, id)) return 'alreadyOwned';
    s.cat.energy = clamp(s.cat.energy - 3);
    s.cat.feelings.petMeter = clamp(s.cat.feelings.petMeter + 6);
    const charm = skillLevel(s.cat.skills.charm);
    const success = rng() < 0.45 + charm * 0.04 + s.cat.bond / 250;
    const gain = success ? Math.round(34 / trick.difficulty) : Math.round(8 / trick.difficulty);
    const progress = Math.min(100, (s.tricks[id] ?? 0) + gain);
    s.tricks[id] = progress;
    s.cat.fun = clamp(s.cat.fun + (success ? 4 : -1));
    events.push({ type: 'trickPractice', trick: id, progress, success });
    addSkill(s, events, 'charm', success ? 2 : 1, now);
    if (progress >= 100) {
      events.push({ type: 'trickLearned', trick: id });
      diary(s, 'trick', { trick: id }, now);
      addXp(s, events, 15, now);
    }
  });
}

export function performTrick(state: GameState, id: TrickId, now: number): ActionResult {
  return act(state, now, (s, events) => {
    if (s.cat.asleep) return 'asleep';
    if (!trickLearned(s, id)) return 'notLearned';
    if (overload(s, events, 10, now)) return;
    const coins = 4 + skillLevel(s.cat.skills.charm) + Math.round(TRICKS[id].difficulty * 2);
    s.coins += coins;
    s.cat.fun = clamp(s.cat.fun + 5);
    s.cat.social = clamp(s.cat.social + 6);
    s.counters.tricks += 1;
    addMoodlet(s, events, 'showOff', now);
    events.push({ type: 'trick', trick: id, coins });
    addBond(s, events, 0.6, now);
    addXp(s, events, 3, now);
  });
}

/** The cat does something with an object in the room. Each activity has a cooldown (its moodlet). */
export function doActivity(state: GameState, id: ActivityId, now: number): ActionResult {
  return act(state, now, (s, events) => {
    const a = ACTIVITIES[id];
    if (s.cat.asleep) return 'asleep';
    if (s.cat.moodlets.some((m) => m.id === a.moodlet && m.until > now)) return 'again';
    if (id === 'box' && s.room.boxUntil <= now) return 'notOwned';
    for (const [k, v] of Object.entries(a.effects) as [StatKey, number][]) s.cat[k] = clamp(s.cat[k] + v);
    s.cat.feelings.boredom = clamp(s.cat.feelings.boredom - 15);
    addMoodlet(s, events, a.moodlet, now);
    events.push({ type: 'activity', id });
  });
}

/** Daily treat: grows with the streak of consecutive days, capped at a week. */
export function claimDaily(state: GameState, now: number): ActionResult {
  return act(state, now, (s, events) => {
    const today = dayKey(now);
    if (s.daily.day === today) return 'alreadyOwned';
    const yesterday = dayKey(new Date(now).setDate(new Date(now).getDate() - 1));
    s.daily.streak = s.daily.day === yesterday ? s.daily.streak + 1 : 1;
    s.daily.day = today;
    const coins = 10 + 5 * Math.min(s.daily.streak, 7);
    s.coins += coins;
    events.push({ type: 'daily', streak: s.daily.streak, coins });
  });
}

// ---------- Saves ----------

/** Upgrades a save from any earlier version. Returns null if it can't be read. */
export function migrate(raw: unknown): GameState | null {
  if (!raw || typeof raw !== 'object') return null;
  const v = raw as Record<string, unknown>;
  if (typeof v.lastTick !== 'number' || typeof v.coins !== 'number' || ![1, 2, 3, 4].includes(v.version as number)) return null;
  const base = createInitialState(v.lastTick);
  base.coins = v.coins;
  base.owned = (Array.isArray(v.owned) ? v.owned : []).filter((id): id is ItemId => typeof id === 'string' && id in ITEMS);
  base.achievements = (Array.isArray(v.achievements) ? v.achievements : []).filter(
    (id): id is AchievementId => typeof id === 'string' && id in ACHIEVEMENTS,
  );
  const obj = (x: unknown): Record<string, unknown> => (x && typeof x === 'object' ? (x as Record<string, unknown>) : {});
  Object.assign(base.counters, obj(v.counters));
  Object.assign(base.plays, obj(v.plays));
  Object.assign(base.best, obj(v.best));
  Object.assign(base.daily, obj(v.daily));
  Object.assign(base.room, obj(v.room));
  if (Array.isArray(v.diary)) base.diary = v.diary as DiaryEntry[];
  if ((v.version as number) >= 4) {
    base.collection = obj(v.collection) as GameState['collection'];
    base.album = obj(v.album) as GameState['album'];
    base.tricks = obj(v.tricks) as GameState['tricks'];
  }
  if ((v.version as number) >= 3) {
    if (Array.isArray(v.wishes)) base.wishes = v.wishes as Wish[];
    if (typeof v.nextWishAt === 'number') base.nextWishAt = v.nextWishAt;
    if (typeof v.wishSeq === 'number') base.wishSeq = v.wishSeq;
  }
  const old = v.cat as Record<string, unknown> | null;
  if (old && typeof old === 'object') {
    const num = (x: unknown, d: number): number => (typeof x === 'number' && Number.isFinite(x) ? x : d);
    const cat = newCat(
      {
        name: String(old.name ?? 'Kitty'),
        sex: old.sex === 'boy' ? 'boy' : 'girl',
        fur: FURS.includes(old.fur as Fur) ? (old.fur as Fur) : 'ginger',
        eyes: EYE_COLORS.includes(old.eyes as EyeColor) ? (old.eyes as EyeColor) : 'green',
        traits: Array.isArray(old.traits) ? (old.traits as TraitId[]) : [],
      },
      num(old.adoptedAt, v.lastTick),
    );
    cat.favoriteFood = typeof old.favoriteFood === 'string' && old.favoriteFood in FOODS ? (old.favoriteFood as FoodId) : 'fish';
    cat.favoriteKnown = Boolean(old.favoriteKnown);
    cat.hunger = num(old.hunger, 70);
    cat.fun = num(old.fun ?? old.happiness, 70);
    cat.energy = num(old.energy, 70);
    cat.hygiene = num(old.hygiene ?? old.cleanliness, 70);
    cat.social = num(old.social, 70);
    cat.bladder = num(old.bladder, 80);
    cat.bond = num(old.bond, 20);
    cat.xp = num(old.xp, 0);
    cat.level = num(old.level, 1);
    cat.asleep = Boolean(old.asleep);
    cat.feelings = { ...cat.feelings, ...obj(old.feelings) } as Feelings;
    if (Array.isArray(old.moodlets)) cat.moodlets = (old.moodlets as ActiveMoodlet[]).filter((m) => m.id in MOODLETS);
    cat.skills = { ...cat.skills, ...obj(old.skills) } as Record<SkillId, number>;
    for (const k of SKILL_IDS) cat.skills[k] = num(cat.skills[k], 0);
    const outfit = obj(old.outfit);
    for (const slot of ['head', 'face', 'neck'] as Slot[]) {
      const id = outfit[slot];
      if (typeof id === 'string' && id in ITEMS) cat.outfit[slot] = id as ItemId;
    }
    const accessory = old.accessory;
    if (typeof accessory === 'string' && accessory in ITEMS) cat.outfit[ITEMS[accessory as ItemId].kind as Slot] = accessory as ItemId;
    base.cat = cat;
  }
  return base;
}
