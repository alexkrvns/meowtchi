import type { StatKey } from '../types';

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
