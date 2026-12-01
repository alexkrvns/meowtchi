import type { GameState } from '../types';
import { skillLevel } from './cat';
import { ITEMS, isWearable, type ItemId } from './items';

export interface Achievement {
  emoji: string;
  reward: number;
  check: (s: GameState) => boolean;
}

const furnitureCount = (s: GameState): number => s.owned.filter((id) => ITEMS[id].kind === 'furniture').length;
const wearableCount = (s: GameState): number => s.owned.filter(isWearable).length;

export const ACHIEVEMENTS = {
  firstMeal: { emoji: '🍽️', reward: 10, check: (s) => s.counters.fed >= 1 },
  gourmet: { emoji: '💖', reward: 20, check: (s) => !!s.cat?.favoriteKnown },
  cuddler: { emoji: '🤗', reward: 25, check: (s) => s.counters.petted >= 50 },
  boundaries: { emoji: '😾', reward: 10, check: (s) => s.counters.hissed >= 1 },
  wishmaker: { emoji: '🌠', reward: 40, check: (s) => s.counters.wishes >= 10 },
  hunter: { emoji: '🐭', reward: 40, check: (s) => s.counters.miceCaught >= 50 },
  fisher: { emoji: '🎣', reward: 40, check: (s) => s.counters.fishCaught >= 50 },
  memory: { emoji: '🧠', reward: 40, check: (s) => s.counters.memoryWins >= 1 },
  allGames: { emoji: '🕹️', reward: 25, check: (s) => Object.values(s.plays).every((n) => n > 0) },
  master: { emoji: '🎓', reward: 60, check: (s) => !!s.cat && Object.values(s.cat.skills).some((xp) => skillLevel(xp) >= 5) },
  squeaky: { emoji: '🫧', reward: 20, check: (s) => s.counters.washed >= 10 },
  fashion: { emoji: '💃', reward: 30, check: (s) => wearableCount(s) >= 3 },
  decorator: { emoji: '🏡', reward: 50, check: (s) => furnitureCount(s) >= 4 },
  rich: { emoji: '💰', reward: 25, check: (s) => s.coins >= 300 },
  gift: { emoji: '🎁', reward: 15, check: (s) => s.counters.gifts >= 1 },
  soulmate: { emoji: '💞', reward: 80, check: (s) => (s.cat?.bond ?? 0) >= 85 },
  grownUp: { emoji: '🐈', reward: 50, check: (s) => (s.cat?.level ?? 0) >= 6 },
  streak: { emoji: '📅', reward: 50, check: (s) => s.daily.streak >= 7 },
  explorer: { emoji: '🧭', reward: 30, check: (s) => s.counters.treasures >= 10 },
  collector: { emoji: '🗃️', reward: 60, check: (s) => SET_IDS.some((id) => setComplete(s, id)) },
  paparazzi: { emoji: '📸', reward: 80, check: (s) => Object.keys(s.album).length >= 11 },
  trickster: { emoji: '🎪', reward: 50, check: (s) => Object.values(s.tricks).filter((p) => (p ?? 0) >= 100).length >= 3 },
  level10: { emoji: '🌟', reward: 120, check: (s) => (s.cat?.level ?? 0) >= 10 },
  perfect: {
    emoji: '🌈',
    reward: 30,
    check: (s) => !!s.cat && (['hunger', 'fun', 'energy', 'hygiene', 'social', 'bladder'] as const).every((k) => s.cat![k] >= 90),
  },
} satisfies Record<string, Achievement>;

export type AchievementId = keyof typeof ACHIEVEMENTS;
export const ACHIEVEMENT_IDS = Object.keys(ACHIEVEMENTS) as AchievementId[];
export type SetId = 'shiny' | 'nature' | 'toys' | 'mystery';
export const SET_IDS: readonly SetId[] = ['shiny', 'nature', 'toys', 'mystery'];
export type Rarity = 'common' | 'rare' | 'legendary';
export const RARITY_WEIGHT: Record<Rarity, number> = { common: 60, rare: 28, legendary: 8 };

export const TREASURE_SETS: Record<SetId, { emoji: string; reward: number; decor: ItemId }> = {
  shiny: { emoji: '✨', reward: 120, decor: 'disco' },
  nature: { emoji: '🍃', reward: 120, decor: 'terrarium' },
  toys: { emoji: '🧸', reward: 120, decor: 'toybasket' },
  mystery: { emoji: '🔮', reward: 200, decor: 'crystal' },
};

export interface Treasure {
  set: SetId;
  emoji: string;
  rarity: Rarity;
}

export const TREASURES = {
  key: { set: 'shiny', emoji: '🔑', rarity: 'common' },
  bellToy: { set: 'shiny', emoji: '🔔', rarity: 'common' },
  paperclip: { set: 'shiny', emoji: '📎', rarity: 'common' },
  luckyCoin: { set: 'shiny', emoji: '🪙', rarity: 'rare' },
  ring: { set: 'shiny', emoji: '💍', rarity: 'rare' },
  gem: { set: 'shiny', emoji: '💎', rarity: 'legendary' },
  leaf: { set: 'nature', emoji: '🍂', rarity: 'common' },
  acorn: { set: 'nature', emoji: '🌰', rarity: 'common' },
  pebble: { set: 'nature', emoji: '🪨', rarity: 'common' },
  shell: { set: 'nature', emoji: '🐚', rarity: 'rare' },
  feather: { set: 'nature', emoji: '🪶', rarity: 'rare' },
  clover: { set: 'nature', emoji: '🍀', rarity: 'legendary' },
  sock: { set: 'toys', emoji: '🧦', rarity: 'common' },
  die: { set: 'toys', emoji: '🎲', rarity: 'common' },
  puzzle: { set: 'toys', emoji: '🧩', rarity: 'common' },
  yoyo: { set: 'toys', emoji: '🪀', rarity: 'rare' },
  duck: { set: 'toys', emoji: '🦆', rarity: 'rare' },
  teddy: { set: 'toys', emoji: '🧸', rarity: 'legendary' },
  pretzel: { set: 'mystery', emoji: '🥨', rarity: 'common' },
  map: { set: 'mystery', emoji: '📜', rarity: 'common' },
  compass: { set: 'mystery', emoji: '🧭', rarity: 'rare' },
  spaceRock: { set: 'mystery', emoji: '🪐', rarity: 'rare' },
  orb: { set: 'mystery', emoji: '🔮', rarity: 'legendary' },
  alien: { set: 'mystery', emoji: '👽', rarity: 'legendary' },
} satisfies Record<string, Treasure>;

export type TreasureId = keyof typeof TREASURES;
export const TREASURE_IDS = Object.keys(TREASURES) as TreasureId[];
export const treasuresOf = (set: SetId): TreasureId[] => TREASURE_IDS.filter((id) => TREASURES[id].set === set);
export const setComplete = (s: GameState, set: SetId): boolean => treasuresOf(set).every((id) => (s.collection[id] ?? 0) > 0);

export function rollTreasure(rng: () => number): TreasureId {
  const total = TREASURE_IDS.reduce((sum, id) => sum + RARITY_WEIGHT[TREASURES[id].rarity], 0);
  let roll = rng() * total;
  for (const id of TREASURE_IDS) {
    roll -= RARITY_WEIGHT[TREASURES[id].rarity];
    if (roll < 0) return id;
  }
  return TREASURE_IDS[0];
}
export interface Trick {
  emoji: string;
  difficulty: number;
  level: number;
}

export const TRICKS = {
  spin: { emoji: '🌀', difficulty: 1, level: 1 },
  jump: { emoji: '🦘', difficulty: 1.3, level: 1 },
  highFive: { emoji: '🙌', difficulty: 1.7, level: 2 },
  roll: { emoji: '🔄', difficulty: 2.2, level: 3 },
  dance: { emoji: '💃', difficulty: 2.8, level: 5 },
} satisfies Record<string, Trick>;

export type TrickId = keyof typeof TRICKS;
export const TRICK_IDS = Object.keys(TRICKS) as TrickId[];
