import {
  FOODS,
  FOOD_IDS,
  INTERACTION_IDS,
  ITEMS,
  ITEM_IDS,
  TRAITS,
  type ItemKind,
  type WishKind,
} from './content';
import {
  addMoodlet,
  addXp,
} from './mutate';
import {
  clamp,
  isOwned,
} from './rules';
import {
  GAME_IDS,
  MIN,
  type Draft,
  type GameEvent,
  type GameState,
  type Rng,
  type Wish,
} from './types';
import { addPoints } from './mutate';
import { WISH_POINTS } from './types';

export interface WishTrigger {
  kind: WishKind;
  target?: string;
  n?: number;
}

export function grantWishes(s: Draft, events: GameEvent[], trigger: WishTrigger, now: number): void {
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
  addPoints(s, events, WISH_POINTS);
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
