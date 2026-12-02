import {
  type AchievementId,
  type ActivityId,
  type BondTier,
  type FoodId,
  type InteractionId,
  type ItemId,
  type MoodletId,
  type SetId,
  type SkillId,
  type Slot,
  type Stage,
  type TraitId,
  type TreasureId,
  type TrickId,
  type WishKind,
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

export type MoodLevel = 'miserable' | 'unhappy' | 'fine' | 'happy' | 'joyful' | 'ecstatic';
export const MOOD_LEVELS: readonly MoodLevel[] = ['miserable', 'unhappy', 'fine', 'happy', 'joyful', 'ecstatic'];

export interface Feelings {
  annoyance: number;
  excitement: number;
  boredom: number;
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
  litter: number;
  puddle: boolean;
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
  | 'notLearned'
  | 'moody';

export type GameEvent =
  | { type: 'levelUp'; level: number; coins: number }
  | { type: 'achievement'; id: AchievementId; reward: number }
  | { type: 'denied'; reason: DeniedReason }
  | { type: 'wokeUp' }
  | { type: 'fellAsleep' }
  | { type: 'warn' }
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
export const FEELING_FADE_PER_MIN = { annoyance: 8, excitement: 10, petMeter: 45 };
export const BOREDOM_PER_MIN = 1;
export const SLEEP_ENERGY_PER_MIN = 5;
export const MAX_CATCH_UP_MIN = 12 * 60;
export const GAME_ENERGY_COST = 12;
export const STARTING_COINS = 30;
export const PET_METER_STEP = 10;
export const PET_TOLERANCE = 84;
export const PET_WARN_AT = 0.7;
export const DOZE_ENERGY = 12;
export const MOOD_COIN_BONUS = 1.25;
export const GIFT_CHANCE_PER_MIN = 0.02;
export const EVENT_CHANCE_PER_MIN = 0.03;
export const TREASURE_CHANCE_PER_MIN = 0.015;
export const LITTER_FULL = 5;
export const MAX_WISHES = 3;
export const DIARY_LIMIT = 80;
export const MIN = 60_000;

export type Draft = GameState & { cat: Cat };
