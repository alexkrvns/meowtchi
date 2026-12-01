import type { GameId } from '../types';
import { type ModPatch } from './mods';

export interface Trait {
  icon: string;
  mods: ModPatch;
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
export type SkillId = 'hunting' | 'agility' | 'smarts' | 'charm';
export const SKILL_IDS: readonly SkillId[] = ['hunting', 'agility', 'smarts', 'charm'];
export const SKILL_ICONS: Record<SkillId, string> = { hunting: '🐭', agility: '🤸', smarts: '🧠', charm: '✨' };
export const GAME_SKILL: Record<GameId, SkillId> = { mouseHunt: 'hunting', fishRain: 'agility', memory: 'smarts' };
export const MAX_SKILL = 10;
export const skillXpFor = (level: number): number => 5 * level * (level + 1);
export const skillLevel = (xp: number): number => {
  let lvl = 0;
  while (lvl < MAX_SKILL && xp >= skillXpFor(lvl + 1)) lvl++;
  return lvl;
};
export type Stage = 'kitten' | 'junior' | 'adult';
export const stageOf = (level: number): Stage => (level < 3 ? 'kitten' : level < 6 ? 'junior' : 'adult');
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
export type WishKind = 'eat' | 'play' | 'score' | 'interact' | 'buy' | 'nap' | 'clean';
