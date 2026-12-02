import type { StatKey } from '../types';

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
export interface Interaction {
  emoji: string;
  price?: number;
  needEnergy?: number;
  effects: Partial<Record<StatKey, number>>;
  bond: number;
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
export interface MoodletDef {
  emoji: string;
  value: number;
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
  adventurer: { emoji: '🧭', value: 15, minutes: 90 },
  scared: { emoji: '😱', value: -15, minutes: 30 },
  friendVisit: { emoji: '🐱', value: 10, minutes: 60 },
  rejected: { emoji: '🙍', value: -8, minutes: 20 },
  potionRush: { emoji: '🌈', value: 40, minutes: 60 },
  visited: { emoji: '🏠', value: 10, minutes: 90 },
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
