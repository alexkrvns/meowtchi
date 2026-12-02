import type { Counters, EyeColor, Fur, GameId } from '../types';
import type { ModPatch } from './mods';
import type { SkillId, TraitId } from './cat';
import type { TreasureId } from './progress';

export type Goal =
  | { kind: 'counter'; key: keyof Counters; n: number }
  | { kind: 'skill'; key: SkillId; n: number }
  | { kind: 'best'; key: GameId; n: number }
  | { kind: 'level'; n: number }
  | { kind: 'bond'; n: number }
  | { kind: 'friends'; n: number; tier: number }
  | { kind: 'wearables'; n: number }
  | { kind: 'album'; n: number }
  | { kind: 'sets'; n: number }
  | { kind: 'tricks'; n: number };

export type RewardTraitId =
  | 'predator'
  | 'charmer'
  | 'model'
  | 'wanderer'
  | 'spoiled'
  | 'steelBladder'
  | 'quickLearner'
  | 'luckyPaws'
  | 'ironStomach'
  | 'unflappable';

export interface RewardTrait {
  emoji: string;
  price: number | null;
  mods: ModPatch;
}

export const REWARD_TRAITS: Record<RewardTraitId, RewardTrait> = {
  predator: { emoji: '🐾', price: null, mods: { gameJoy: 1.3, xp: 1.1 } },
  charmer: { emoji: '💫', price: null, mods: { decay: { social: 0.6 }, bond: 1.3 } },
  model: { emoji: '📸', price: null, mods: { decay: { hygiene: 0.7, fun: 0.85 } } },
  wanderer: { emoji: '🧭', price: null, mods: { boredom: 0.6, decay: { energy: 0.85 } } },
  spoiled: { emoji: '👑', price: null, mods: { foodJoy: 1.3, petJoy: 1.3 } },
  steelBladder: { emoji: '🚽', price: 900, mods: { decay: { bladder: 0.6 } } },
  quickLearner: { emoji: '🎓', price: 1200, mods: { xp: 1.25 } },
  luckyPaws: { emoji: '🍀', price: 1000, mods: {} },
  ironStomach: { emoji: '🍖', price: 800, mods: { decay: { hunger: 0.8 } } },
  unflappable: { emoji: '🧘', price: 700, mods: { petTolerance: 1.4, washPenalty: 0.6 } },
};

export const REWARD_TRAIT_IDS = Object.keys(REWARD_TRAITS) as RewardTraitId[];

export type PotionId = 'refresh' | 'catnipBomb';
export const POTIONS: Record<PotionId, { emoji: string; price: number }> = {
  refresh: { emoji: '🧪', price: 300 },
  catnipBomb: { emoji: '🌿', price: 400 },
};
export const POTION_IDS = Object.keys(POTIONS) as PotionId[];

export type AspirationId = 'hunter' | 'socialite' | 'fashion' | 'explorer' | 'pampered';

export interface Aspiration {
  emoji: string;
  trait: RewardTraitId;
  tiers: Goal[][];
}

export const TIER_POINTS = [150, 300, 500, 800];

export const ASPIRATIONS: Record<AspirationId, Aspiration> = {
  hunter: {
    emoji: '🐭',
    trait: 'predator',
    tiers: [
      [{ kind: 'counter', key: 'miceCaught', n: 10 }, { kind: 'counter', key: 'gamesPlayed', n: 3 }],
      [{ kind: 'skill', key: 'hunting', n: 3 }, { kind: 'best', key: 'mouseHunt', n: 15 }],
      [{ kind: 'counter', key: 'miceCaught', n: 60 }, { kind: 'counter', key: 'adventures', n: 3 }],
      [{ kind: 'skill', key: 'hunting', n: 6 }, { kind: 'best', key: 'mouseHunt', n: 28 }],
    ],
  },
  socialite: {
    emoji: '💬',
    trait: 'charmer',
    tiers: [
      [{ kind: 'counter', key: 'petted', n: 20 }, { kind: 'counter', key: 'interactions', n: 10 }],
      [{ kind: 'bond', n: 25 }, { kind: 'friends', n: 1, tier: 30 }],
      [{ kind: 'skill', key: 'charm', n: 4 }, { kind: 'friends', n: 3, tier: 30 }],
      [{ kind: 'bond', n: 85 }, { kind: 'friends', n: 1, tier: 85 }],
    ],
  },
  fashion: {
    emoji: '💅',
    trait: 'model',
    tiers: [
      [{ kind: 'wearables', n: 2 }, { kind: 'album', n: 3 }],
      [{ kind: 'wearables', n: 5 }, { kind: 'counter', key: 'photos', n: 10 }],
      [{ kind: 'wearables', n: 8 }, { kind: 'album', n: 8 }],
      [{ kind: 'wearables', n: 12 }, { kind: 'album', n: 11 }],
    ],
  },
  explorer: {
    emoji: '🧭',
    trait: 'wanderer',
    tiers: [
      [{ kind: 'counter', key: 'adventures', n: 2 }, { kind: 'counter', key: 'treasures', n: 3 }],
      [{ kind: 'counter', key: 'adventures', n: 6 }, { kind: 'counter', key: 'treasures', n: 10 }],
      [{ kind: 'sets', n: 1 }, { kind: 'counter', key: 'adventures', n: 15 }],
      [{ kind: 'sets', n: 4 }, { kind: 'counter', key: 'adventures', n: 30 }],
    ],
  },
  pampered: {
    emoji: '👑',
    trait: 'spoiled',
    tiers: [
      [{ kind: 'counter', key: 'wishes', n: 3 }, { kind: 'counter', key: 'fed', n: 10 }],
      [{ kind: 'tricks', n: 2 }, { kind: 'level', n: 5 }],
      [{ kind: 'counter', key: 'wishes', n: 15 }, { kind: 'tricks', n: 4 }],
      [{ kind: 'level', n: 10 }, { kind: 'counter', key: 'wishes', n: 40 }],
    ],
  },
};

export const ASPIRATION_IDS = Object.keys(ASPIRATIONS) as AspirationId[];

export type AdventureId = 'garden' | 'rooftop' | 'park' | 'forest';
export type AdventureOutcome = 'great' | 'good' | 'meh' | 'bad';

export interface Adventure {
  emoji: string;
  minutes: number;
  level: number;
  energy: number;
  coins: [number, number];
  treasures: number;
  difficulty: number;
}

export const ADVENTURES: Record<AdventureId, Adventure> = {
  garden: { emoji: '🌷', minutes: 10, level: 1, energy: 15, coins: [8, 20], treasures: 1, difficulty: 0 },
  rooftop: { emoji: '🏙️', minutes: 30, level: 3, energy: 25, coins: [20, 45], treasures: 1, difficulty: 0.1 },
  park: { emoji: '🌳', minutes: 60, level: 5, energy: 35, coins: [40, 80], treasures: 2, difficulty: 0.15 },
  forest: { emoji: '🌲', minutes: 120, level: 7, energy: 45, coins: [80, 160], treasures: 3, difficulty: 0.25 },
};

export const ADVENTURE_IDS = Object.keys(ADVENTURES) as AdventureId[];
export const STORIES_PER_OUTCOME = 3;

export type NeighborId = 'biscuit' | 'luna' | 'tank' | 'pixie' | 'sir' | 'mango';

export interface Neighbor {
  name: string;
  fur: Fur;
  eyes: EyeColor;
  trait: TraitId;
}

export const NEIGHBORS: Record<NeighborId, Neighbor> = {
  biscuit: { name: 'Biscuit', fur: 'cream', eyes: 'amber', trait: 'foodie' },
  luna: { name: 'Luna', fur: 'black', eyes: 'green', trait: 'shy' },
  tank: { name: 'Tank', fur: 'gray', eyes: 'amber', trait: 'lazy' },
  pixie: { name: 'Pixie', fur: 'calico', eyes: 'blue', trait: 'playful' },
  sir: { name: 'Sir Whiskers', fur: 'tuxedo', eyes: 'green', trait: 'sassy' },
  mango: { name: 'Mango', fur: 'ginger', eyes: 'odd', trait: 'cuddly' },
};

export const NEIGHBOR_IDS = Object.keys(NEIGHBORS) as NeighborId[];

export type SocialId = 'play' | 'groom' | 'share' | 'hiss';
export const SOCIALS: Record<SocialId, { emoji: string; friendship: number; price?: number }> = {
  play: { emoji: '🧶', friendship: 9 },
  groom: { emoji: '👅', friendship: 6 },
  share: { emoji: '🍪', friendship: 12, price: 5 },
  hiss: { emoji: '😾', friendship: -15 },
};
export const SOCIAL_IDS = Object.keys(SOCIALS) as SocialId[];

const GOOD_PAIRS: [TraitId, TraitId][] = [
  ['playful', 'playful'],
  ['playful', 'curious'],
  ['cuddly', 'cuddly'],
  ['cuddly', 'shy'],
  ['lazy', 'lazy'],
  ['foodie', 'foodie'],
  ['neat', 'sassy'],
];
const BAD_PAIRS: [TraitId, TraitId][] = [
  ['sassy', 'cuddly'],
  ['playful', 'lazy'],
  ['sassy', 'shy'],
  ['neat', 'playful'],
];

export function compatibility(mine: readonly TraitId[], theirs: TraitId): number {
  let score = 1;
  for (const t of mine) {
    if (GOOD_PAIRS.some(([a, b]) => (a === t && b === theirs) || (b === t && a === theirs))) score += 0.35;
    if (BAD_PAIRS.some(([a, b]) => (a === t && b === theirs) || (b === t && a === theirs))) score -= 0.35;
  }
  return Math.max(0.3, Math.min(1.8, score));
}

export type FriendTier = 'stranger' | 'acquaintance' | 'friend' | 'goodFriend' | 'bestFriend';
export const FRIEND_TIERS: readonly [FriendTier, number][] = [
  ['stranger', -100],
  ['acquaintance', 10],
  ['friend', 30],
  ['goodFriend', 60],
  ['bestFriend', 85],
];
export const friendTier = (v: number): FriendTier => {
  let tier: FriendTier = 'stranger';
  for (const [name, min] of FRIEND_TIERS) if (v >= min) tier = name;
  return tier;
};

export interface DailyGoalDef {
  key: keyof Counters;
  n: number;
  emoji: string;
}

export const DAILY_GOAL_POOL: DailyGoalDef[] = [
  { key: 'fed', n: 3, emoji: '🍽️' },
  { key: 'petted', n: 10, emoji: '🤗' },
  { key: 'gamesPlayed', n: 2, emoji: '🎮' },
  { key: 'wishes', n: 1, emoji: '🌠' },
  { key: 'photos', n: 2, emoji: '📸' },
  { key: 'interactions', n: 5, emoji: '💬' },
  { key: 'adventures', n: 1, emoji: '🧭' },
  { key: 'socials', n: 3, emoji: '🐱' },
  { key: 'washed', n: 1, emoji: '🫧' },
  { key: 'treasures', n: 1, emoji: '💎' },
];

export const DAILY_GOAL_COINS = 25;
export const DAILY_GOAL_POINTS = 60;
export const DAILY_ALL_POINTS = 150;
export const LUCKY_TREASURE: TreasureId = 'clover';
