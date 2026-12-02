import { ASPIRATIONS, NEIGHBOR_IDS, SET_IDS, TRICK_IDS, isWearable, setComplete, skillLevel, type Goal } from './content';
import type { GameState } from './types';

export function goalProgress(s: GameState, goal: Goal): [number, number] {
  const cat = s.cat;
  switch (goal.kind) {
    case 'counter':
      return [s.counters[goal.key], goal.n];
    case 'skill':
      return [cat ? skillLevel(cat.skills[goal.key]) : 0, goal.n];
    case 'best':
      return [s.best[goal.key], goal.n];
    case 'level':
      return [cat?.level ?? 0, goal.n];
    case 'bond':
      return [Math.floor(cat?.bond ?? 0), goal.n];
    case 'friends':
      return [NEIGHBOR_IDS.filter((id) => (s.friends[id] ?? 0) >= goal.tier).length, goal.n];
    case 'wearables':
      return [s.owned.filter(isWearable).length, goal.n];
    case 'album':
      return [Object.keys(s.album).length, goal.n];
    case 'sets':
      return [SET_IDS.filter((id) => setComplete(s, id)).length, goal.n];
    case 'tricks':
      return [TRICK_IDS.filter((id) => (s.tricks[id] ?? 0) >= 100).length, goal.n];
  }
}

export const goalDone = (s: GameState, goal: Goal): boolean => {
  const [cur, n] = goalProgress(s, goal);
  return cur >= n;
};

export function currentTier(s: GameState): { goals: Goal[]; tier: number } | null {
  if (!s.aspiration) return null;
  const tier = s.aspirationTiers[s.aspiration] ?? 0;
  const goals = ASPIRATIONS[s.aspiration].tiers[tier];
  return goals ? { goals, tier } : null;
}

export const dailyProgress = (s: GameState, index: number): number => {
  const g = s.dailyGoals[index];
  return g ? Math.min(g.n, s.counters[g.key] - g.start) : 0;
};
