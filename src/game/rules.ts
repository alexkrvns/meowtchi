import {
  FOOD_IDS,
  ITEMS,
  MAX_TRAITS,
  MOODLETS,
  TRAITS,
  combineMods,
  stageOf,
  type ItemId,
  type Mods,
  type MoodletId,
  type Stage,
  type TraitId,
  REWARD_TRAITS,
} from './content';
import {
  MIN,
  MOOD_LEVELS,
  STARTING_COINS,
  STAT_KEYS,
  type Cat,
  type EyeColor,
  type Fur,
  type GameState,
  type Mood,
  type MoodLevel,
  type Rng,
  type Sex,
} from './types';

export const clamp = (v: number, min = 0, max = 100): number => Math.min(max, Math.max(min, v));

export const xpToNext = (level: number): number => 40 + (level - 1) * 30;

export const dayKey = (now: number): string => {
  const d = new Date(now);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export function createInitialState(now: number): GameState {
  return {
    version: 5,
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
      adventures: 0,
      socials: 0,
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
    points: 0,
    aspiration: null,
    aspirationTiers: {},
    rewardTraits: [],
    adventure: null,
    friends: {},
    visitor: null,
    dailyGoals: [],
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
    ...state.rewardTraits.map((id) => REWARD_TRAITS[id].mods),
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

export const moodXpFactor = (level: MoodLevel): number => 0.5 + MOOD_LEVELS.indexOf(level) * 0.2;

export const stage = (cat: Cat): Stage => stageOf(cat.level);

export const isOwned = (state: GameState, id: ItemId): boolean =>
  (ITEMS[id].price === 0 && !ITEMS[id].unlock) || state.owned.includes(id);
