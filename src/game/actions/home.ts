import {
  ITEMS,
  isWearable,
  type ItemId,
} from '../content';
import {
  act,
  addMoodlet,
  applyItem,
} from '../mutate';
import {
  dayKey,
  isOwned,
} from '../rules';
import {
  type ActionResult,
  type GameState,
} from '../types';
import {
  grantWishes,
} from '../wishes';
import { makeDailyGoals } from './life';
import type { Rng } from '../types';

export function buy(state: GameState, id: ItemId, now: number): ActionResult {
  return act(state, now, (s, events) => {
    const item = ITEMS[id];
    if (isOwned(s, id)) return 'alreadyOwned';
    if (item.unlock || s.cat.level < item.level) return 'locked';
    if (s.coins < item.price) return 'noCoins';
    s.coins -= item.price;
    s.owned.push(id);
    applyItem(s, id);
    if (isWearable(id)) addMoodlet(s, events, 'newLook', now);
    grantWishes(s, events, { kind: 'buy', target: item.kind }, now);
  });
}

export function useItem(state: GameState, id: ItemId, now: number): ActionResult {
  return act(state, now, (s) => {
    if (!isOwned(s, id)) return 'notOwned';
    const kind = ITEMS[id].kind;
    if (kind === 'wallpaper') s.room.wallpaper = id;
    else if (kind === 'furniture') {
      const i = s.room.furniture.indexOf(id);
      if (i >= 0) s.room.furniture.splice(i, 1);
      else s.room.furniture.push(id);
    } else {
      s.cat.outfit[kind] = s.cat.outfit[kind] === id ? null : id;
    }
  });
}

export const isInUse = (state: GameState, id: ItemId): boolean => {
  const kind = ITEMS[id].kind;
  if (kind === 'wallpaper') return state.room.wallpaper === id;
  if (kind === 'furniture') return state.room.furniture.includes(id);
  return state.cat?.outfit[kind] === id;
};

export function claimDaily(state: GameState, now: number, rng: Rng = Math.random): ActionResult {
  return act(state, now, (s, events) => {
    const today = dayKey(now);
    if (s.daily.day === today) return 'alreadyOwned';
    const yesterday = dayKey(new Date(now).setDate(new Date(now).getDate() - 1));
    s.daily.streak = s.daily.day === yesterday ? s.daily.streak + 1 : 1;
    s.daily.day = today;
    const coins = 10 + 5 * Math.min(s.daily.streak, 7);
    s.dailyGoals = makeDailyGoals(s.counters, rng);
    s.coins += coins;
    events.push({ type: 'daily', streak: s.daily.streak, coins });
  });
}
