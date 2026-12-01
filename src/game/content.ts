import type { GameId, GameState, StatKey } from './state';

/** Multipliers that traits and furniture apply to the simulation. 1 = no effect. */
export interface Mods {
  decay: Record<StatKey, number>;
  boredom: number;
  sleepRate: number;
  petJoy: number;
  petTolerance: number;
  washPenalty: number;
  foodJoy: number;
  gameJoy: number;
  xp: number;
  bond: number;
}

export type ModPatch = Partial<Omit<Mods, 'decay'>> & { decay?: Partial<Record<StatKey, number>> };

export const NEUTRAL_MODS: Mods = {
  decay: { hunger: 1, fun: 1, energy: 1, hygiene: 1, social: 1, bladder: 1 },
  boredom: 1,
  sleepRate: 1,
  petJoy: 1,
  petTolerance: 1,
  washPenalty: 1,
  foodJoy: 1,
  gameJoy: 1,
  xp: 1,
  bond: 1,
};

export function combineMods(patches: readonly ModPatch[]): Mods {
  const m: Mods = structuredClone(NEUTRAL_MODS);
  for (const p of patches) {
    for (const [k, v] of Object.entries(p)) {
      if (k === 'decay') continue;
      m[k as Exclude<keyof Mods, 'decay'>] *= v as number;
    }
    for (const [k, v] of Object.entries(p.decay ?? {})) m.decay[k as StatKey] *= v;
  }
  return m;
}

// ---------- Personality ----------

export interface Trait {
  icon: string;
  mods: ModPatch;
  /** Wish kinds this cat asks for more often. */
  wishes?: WishKind[];
}

export const TRAITS = {
  playful: { icon: '🧶', mods: { decay: { energy: 1.2, fun: 1.2 }, gameJoy: 1.5, boredom: 1.5 }, wishes: ['play', 'score'] },
  lazy: { icon: '😴', mods: { decay: { energy: 0.6 }, sleepRate: 1.3, gameJoy: 0.8, boredom: 0.6 }, wishes: ['nap'] },
  foodie: { icon: '🍗', mods: { decay: { hunger: 1.3 }, foodJoy: 1.6 }, wishes: ['eat', 'eat'] },
  cuddly: { icon: '🫶', mods: { petJoy: 1.6, petTolerance: 2, bond: 1.4, decay: { social: 1.25 } }, wishes: ['interact', 'interact'] },
  sassy: { icon: '💅', mods: { petTolerance: 0.6, washPenalty: 1.5, decay: { fun: 0.75, social: 0.7 } }, wishes: ['buy'] },
  neat: { icon: '✨', mods: { decay: { hygiene: 0.6 }, washPenalty: 0.5 }, wishes: ['clean'] },
  curious: { icon: '🔭', mods: { xp: 1.3, boredom: 1.2 }, wishes: ['play', 'buy'] },
  shy: { icon: '🙈', mods: { bond: 0.7, petTolerance: 0.8, decay: { fun: 0.85, social: 0.6 } }, wishes: ['nap'] },
} satisfies Record<string, Trait>;

export type TraitId = keyof typeof TRAITS;
export const TRAIT_IDS = Object.keys(TRAITS) as TraitId[];
export const MAX_TRAITS = 2;

// ---------- Food ----------

export interface Food {
  price: number;
  level: number;
  hunger: number;
  fun: number;
  energy: number;
  emoji: string;
}

export const FOODS = {
  kibble: { price: 0, level: 1, hunger: 18, fun: 2, energy: 0, emoji: '🥣' },
  fish: { price: 8, level: 1, hunger: 35, fun: 8, energy: 0, emoji: '🐟' },
  cream: { price: 15, level: 1, hunger: 15, fun: 22, energy: 0, emoji: '🥛' },
  catnip: { price: 20, level: 2, hunger: 4, fun: 30, energy: 15, emoji: '🌿' },
  shrimp: { price: 25, level: 3, hunger: 45, fun: 15, energy: 5, emoji: '🍤' },
} satisfies Record<string, Food>;

export type FoodId = keyof typeof FOODS;
export const FOOD_IDS = Object.keys(FOODS) as FoodId[];

// ---------- Interactions (the pie menu) ----------

export interface Interaction {
  emoji: string;
  price?: number;
  needEnergy?: number;
  effects: Partial<Record<StatKey, number>>;
  bond: number;
  /** How much attention it uses up. Too much attention → hiss. */
  meter: number;
}

export const INTERACTIONS = {
  talk: { emoji: '💬', effects: { social: 15, fun: 2 }, bond: 0.6, meter: 8 },
  boop: { emoji: '👃', effects: { social: 6, fun: 4 }, bond: 0.3, meter: 6 },
  yarn: { emoji: '🧶', needEnergy: 8, effects: { fun: 14, energy: -5, social: 4 }, bond: 0.5, meter: 6 },
  brush: { emoji: '🪮', effects: { hygiene: 15, social: 6 }, bond: 0.5, meter: 10 },
  treat: { emoji: '🍪', price: 5, effects: { hunger: 8, fun: 8 }, bond: 1, meter: 0 },
  bellyRub: { emoji: '🤲', effects: { fun: 10, social: 12 }, bond: 1.5, meter: 14 },
  laser: { emoji: '🔴', needEnergy: 10, effects: { fun: 6, energy: -3, social: 2 }, bond: 0.2, meter: 0 },
} satisfies Record<string, Interaction>;

export type InteractionId = keyof typeof INTERACTIONS;
export const INTERACTION_IDS = Object.keys(INTERACTIONS) as InteractionId[];

// ---------- Moodlets ----------

export interface MoodletDef {
  emoji: string;
  value: number;
  /** Duration in minutes. Derived moodlets (computed from the state) have none. */
  minutes?: number;
}

export const MOODLETS = {
  wellFed: { emoji: '😋', value: 10, minutes: 60 },
  favoriteMeal: { emoji: '💖', value: 20, minutes: 120 },
  catnip: { emoji: '🌿', value: 25, minutes: 20 },
  overpetted: { emoji: '😾', value: -15, minutes: 10 },
  wetFur: { emoji: '💦', value: -15, minutes: 10 },
  squeaky: { emoji: '🫧', value: 10, minutes: 90 },
  wellRested: { emoji: '😌', value: 15, minutes: 120 },
  champion: { emoji: '🏆', value: 15, minutes: 60 },
  newLook: { emoji: '💅', value: 10, minutes: 180 },
  wishGranted: { emoji: '🌠', value: 12, minutes: 60 },
  boxFort: { emoji: '📦', value: 15, minutes: 60 },
  birdWatch: { emoji: '🐦', value: 10, minutes: 30 },
  bellyRub: { emoji: '🥰', value: 15, minutes: 30 },
  betrayed: { emoji: '😤', value: -10, minutes: 15 },
  accident: { emoji: '😳', value: -15, minutes: 30 },
  windowWatch: { emoji: '🪟', value: 6, minutes: 20 },
  fishTV: { emoji: '📺', value: 8, minutes: 30 },
  treeTop: { emoji: '🏰', value: 10, minutes: 30 },
  sunbath: { emoji: '☀️', value: 10, minutes: 40 },
  biscuits: { emoji: '🥖', value: 8, minutes: 30 },
  plantNibble: { emoji: '🌱', value: 4, minutes: 20 },
  chaos: { emoji: '😈', value: 6, minutes: 20 },
  showOff: { emoji: '🌟', value: 10, minutes: 30 },
  redDot: { emoji: '🔴', value: 12, minutes: 20 },
  treasure: { emoji: '💎', value: 8, minutes: 30 },
  napped: { emoji: '🛏️', value: 6, minutes: 30 },
  // derived
  starving: { emoji: '🍽️', value: -20 },
  exhausted: { emoji: '🥱', value: -15 },
  filthy: { emoji: '🤢', value: -15 },
  lonely: { emoji: '💔', value: -15 },
  bored: { emoji: '😑', value: -10 },
  mustGo: { emoji: '🚽', value: -15 },
  smellyLitter: { emoji: '🪰', value: -15 },
  cozyHome: { emoji: '🏡', value: 10 },
  soulmate: { emoji: '💞', value: 10 },
} satisfies Record<string, MoodletDef>;

export type MoodletId = keyof typeof MOODLETS;

// ---------- Skills ----------

export type SkillId = 'hunting' | 'agility' | 'smarts' | 'charm';
export const SKILL_IDS: readonly SkillId[] = ['hunting', 'agility', 'smarts', 'charm'];
export const SKILL_ICONS: Record<SkillId, string> = { hunting: '🐭', agility: '🤸', smarts: '🧠', charm: '✨' };
export const GAME_SKILL: Record<GameId, SkillId> = { mouseHunt: 'hunting', fishRain: 'agility', memory: 'smarts' };
export const MAX_SKILL = 10;
/** Total XP needed to reach a skill level: 10, 30, 60, 100… */
export const skillXpFor = (level: number): number => 5 * level * (level + 1);
export const skillLevel = (xp: number): number => {
  let lvl = 0;
  while (lvl < MAX_SKILL && xp >= skillXpFor(lvl + 1)) lvl++;
  return lvl;
};

// ---------- Life stages ----------

export type Stage = 'kitten' | 'junior' | 'adult';
export const stageOf = (level: number): Stage => (level < 3 ? 'kitten' : level < 6 ? 'junior' : 'adult');

// ---------- Wishes ----------

export type WishKind = 'eat' | 'play' | 'score' | 'interact' | 'buy' | 'nap' | 'clean';

// ---------- Items: wardrobe and room ----------

export type Slot = 'head' | 'face' | 'neck';
export const SLOTS: readonly Slot[] = ['head', 'face', 'neck'];
export type ItemKind = Slot | 'wallpaper' | 'furniture';

export interface Item {
  kind: ItemKind;
  price: number;
  level: number;
  emoji: string;
  mods?: ModPatch;
  /** Not for sale: unlocked by completing a treasure set. */
  unlock?: SetId;
}

const ITEM_DATA = {
  bow: { kind: 'head', price: 30, level: 1, emoji: '🎀' },
  flower: { kind: 'head', price: 45, level: 1, emoji: '🌸' },
  beanie: { kind: 'head', price: 60, level: 2, emoji: '🧶' },
  party: { kind: 'head', price: 60, level: 2, emoji: '🥳' },
  wizard: { kind: 'head', price: 140, level: 5, emoji: '🧙' },
  crown: { kind: 'head', price: 220, level: 8, emoji: '👑' },
  round: { kind: 'face', price: 50, level: 1, emoji: '🤓' },
  glasses: { kind: 'face', price: 90, level: 3, emoji: '😎' },
  monocle: { kind: 'face', price: 120, level: 6, emoji: '🧐' },
  bell: { kind: 'neck', price: 25, level: 1, emoji: '🔔' },
  bandana: { kind: 'neck', price: 40, level: 1, emoji: '🧣' },
  bowtie: { kind: 'neck', price: 70, level: 3, emoji: '🎗️' },
  cozy: { kind: 'wallpaper', price: 0, level: 1, emoji: '🧡' },
  mint: { kind: 'wallpaper', price: 80, level: 2, emoji: '🌿' },
  dusk: { kind: 'wallpaper', price: 120, level: 4, emoji: '🌆' },
  sakura: { kind: 'wallpaper', price: 150, level: 6, emoji: '🌸' },
  space: { kind: 'wallpaper', price: 250, level: 9, emoji: '🪐' },
  rug: { kind: 'furniture', price: 60, level: 1, emoji: '🟠', mods: { bond: 1.1 } },
  plant: { kind: 'furniture', price: 40, level: 1, emoji: '🪴', mods: { decay: { hygiene: 0.9 } } },
  bed: { kind: 'furniture', price: 100, level: 2, emoji: '🛏️', mods: { sleepRate: 1.4 } },
  lamp: { kind: 'furniture', price: 80, level: 2, emoji: '💡', mods: { decay: { energy: 0.9 } } },
  tree: { kind: 'furniture', price: 160, level: 3, emoji: '🌳', mods: { decay: { fun: 0.85 } } },
  fishbowl: { kind: 'furniture', price: 120, level: 4, emoji: '🐠', mods: { boredom: 0.6, decay: { social: 0.85 } } },
  disco: { kind: 'furniture', price: 0, level: 1, emoji: '🪩', unlock: 'shiny', mods: { decay: { fun: 0.85 } } },
  terrarium: { kind: 'furniture', price: 0, level: 1, emoji: '🌵', unlock: 'nature', mods: { decay: { hygiene: 0.9 } } },
  toybasket: { kind: 'furniture', price: 0, level: 1, emoji: '🧺', unlock: 'toys', mods: { boredom: 0.7 } },
  crystal: { kind: 'furniture', price: 0, level: 1, emoji: '🔮', unlock: 'mystery', mods: { xp: 1.1 } },
} satisfies Record<string, Item>;

export type ItemId = keyof typeof ITEM_DATA;
export const ITEMS: Record<ItemId, Item> = ITEM_DATA;
export const ITEM_IDS = Object.keys(ITEMS) as ItemId[];
export const itemsOfKind = (kind: ItemKind): ItemId[] => ITEM_IDS.filter((id) => ITEMS[id].kind === kind);
export const isWearable = (id: ItemId): boolean => SLOTS.includes(ITEMS[id].kind as Slot);

// ---------- Bond ----------

export type BondTier = 'stranger' | 'friend' | 'buddy' | 'soulmate';
export const BOND_TIERS: readonly [BondTier, number][] = [
  ['stranger', 0],
  ['friend', 25],
  ['buddy', 55],
  ['soulmate', 85],
];
export const bondTier = (bond: number): BondTier => {
  let tier: BondTier = 'stranger';
  for (const [name, min] of BOND_TIERS) if (bond >= min) tier = name;
  return tier;
};

// ---------- Achievements ----------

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

// ---------- Collections ----------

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

// ---------- Tricks ----------

export interface Trick {
  emoji: string;
  /** Higher = more practice needed. */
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

// ---------- Room activities (clickable objects + autonomy) ----------

export interface Activity {
  moodlet: MoodletId;
  effects: Partial<Record<StatKey, number>>;
}

export const ACTIVITIES = {
  window: { moodlet: 'windowWatch', effects: { fun: 6 } },
  fishbowl: { moodlet: 'fishTV', effects: { fun: 8, social: 3 } },
  tree: { moodlet: 'treeTop', effects: { fun: 10, energy: -4 } },
  sunbeam: { moodlet: 'sunbath', effects: { energy: 6, fun: 3 } },
  rug: { moodlet: 'biscuits', effects: { social: 4, fun: 3 } },
  box: { moodlet: 'boxFort', effects: { fun: 8 } },
  plant: { moodlet: 'plantNibble', effects: { fun: 4, hygiene: -2 } },
  shelf: { moodlet: 'chaos', effects: { fun: 6 } },
  bed: { moodlet: 'napped', effects: { energy: 10 } },
} satisfies Record<string, Activity>;

export type ActivityId = keyof typeof ACTIVITIES;
