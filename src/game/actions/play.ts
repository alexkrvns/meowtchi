import {
  GAME_SKILL,
  TRICKS,
  skillLevel,
  type TrickId,
} from '../content';
import {
  act,
  addBond,
  addMoodlet,
  addSkill,
  addXp,
  diary,
  findTreasure,
  overload,
} from '../mutate';
import {
  clamp,
  modsOf,
} from '../rules';
import {
  GAME_ENERGY_COST,
  type ActionResult,
  type Cat,
  type DeniedReason,
  type GameId,
  type GameState,
  type Rng,
} from '../types';
import {
  grantWishes,
} from '../wishes';
import { moodLevel, moodScore } from '../rules';
import { MOOD_COIN_BONUS } from '../types';

const miserable = (state: GameState, now: number): boolean => moodLevel(moodScore(state, now)) === 'miserable';

export function canPlay(state: GameState, now: number = state.lastTick): DeniedReason | null {
  if (!state.cat) return 'noCat';
  if (state.adventure) return 'away';
  if (state.cat.asleep) return 'asleep';
  if (miserable(state, now)) return 'moody';
  if (state.cat.feelings.annoyance >= 70) return 'grumpy';
  if (state.cat.energy < GAME_ENERGY_COST) return 'tooTired';
  return null;
}

export interface GameResult {
  score: number;
  caught: number;
  won?: boolean;
}

export const gameCoins = (cat: Cat, game: GameId, score: number): number =>
  Math.round(Math.max(0, Math.floor(score)) * (1 + skillLevel(cat.skills[GAME_SKILL[game]]) * 0.05));

export function gameReward(state: GameState, game: GameId, score: number, now: number): { coins: number; bonus: boolean } {
  if (!state.cat) return { coins: 0, bonus: false };
  const level = moodLevel(moodScore(state, now));
  const bonus = level === 'joyful' || level === 'ecstatic';
  const base = gameCoins(state.cat, game, score);
  return { coins: bonus ? Math.round(base * MOOD_COIN_BONUS) : base, bonus };
}

export function finishGame(state: GameState, game: GameId, result: GameResult, now: number, rng: Rng = Math.random): ActionResult {
  return act(state, now, (s, events) => {
    if (s.adventure) return 'away';
    const score = Math.max(0, Math.floor(result.score));
    const mods = modsOf(s);
    s.cat.energy = clamp(s.cat.energy - GAME_ENERGY_COST);
    s.cat.fun = clamp(s.cat.fun + Math.min(25, 8 + score) * mods.gameJoy);
    s.cat.social = clamp(s.cat.social + 8);
    s.cat.feelings.excitement = clamp(s.cat.feelings.excitement + 50);
    s.cat.feelings.boredom = 0;
    s.coins += gameReward(state, game, score, now).coins;
    s.counters.gamesPlayed += 1;
    s.plays[game] += 1;
    const caught = Math.max(0, Math.floor(result.caught));
    if (game === 'mouseHunt') s.counters.miceCaught += caught;
    else if (game === 'fishRain') s.counters.fishCaught += caught;
    else {
      s.counters.pairsFound += caught;
      if (result.won) s.counters.memoryWins += 1;
    }
    if (score > s.best[game]) {
      if (s.best[game] > 0) {
        events.push({ type: 'newBest', game, score });
        diary(s, 'best', { game, score }, now);
        addMoodlet(s, events, 'champion', now);
      }
      s.best[game] = score;
    } else if (result.won) addMoodlet(s, events, 'champion', now);
    addSkill(s, events, GAME_SKILL[game], 3 + Math.floor(score / 2), now);
    addBond(s, events, 2, now);
    addXp(s, events, 5 + score, now);
    grantWishes(s, events, { kind: 'play', target: game }, now);
    grantWishes(s, events, { kind: 'score', target: game, n: score }, now);
    if (score >= 15 && rng() < 0.3) findTreasure(s, events, rng, now);
  });
}

export const trickLearned = (state: GameState, id: TrickId): boolean => (state.tricks[id] ?? 0) >= 100;

export function practiceTrick(state: GameState, id: TrickId, now: number, rng: Rng = Math.random): ActionResult {
  return act(state, now, (s, events) => {
    if (s.adventure) return 'away';
    const trick = TRICKS[id];
    if (s.cat.asleep) return 'asleep';
    if (s.cat.level < trick.level) return 'locked';
    if (s.cat.energy < 6) return 'tooTired';
    if (s.cat.feelings.annoyance >= 50) return 'grumpy';
    if (miserable(s, now)) return 'moody';
    if (trickLearned(s, id)) return 'alreadyOwned';
    s.cat.energy = clamp(s.cat.energy - 3);
    s.cat.feelings.petMeter = clamp(s.cat.feelings.petMeter + 6);
    const charm = skillLevel(s.cat.skills.charm);
    const success = rng() < 0.45 + charm * 0.04 + s.cat.bond / 250;
    const gain = success ? Math.round(34 / trick.difficulty) : Math.round(8 / trick.difficulty);
    const progress = Math.min(100, (s.tricks[id] ?? 0) + gain);
    s.tricks[id] = progress;
    s.cat.fun = clamp(s.cat.fun + (success ? 4 : -1));
    events.push({ type: 'trickPractice', trick: id, progress, success });
    addSkill(s, events, 'charm', success ? 2 : 1, now);
    if (progress >= 100) {
      events.push({ type: 'trickLearned', trick: id });
      diary(s, 'trick', { trick: id }, now);
      addXp(s, events, 15, now);
    }
  });
}

export function performTrick(state: GameState, id: TrickId, now: number): ActionResult {
  return act(state, now, (s, events) => {
    if (s.adventure) return 'away';
    if (s.cat.asleep) return 'asleep';
    if (!trickLearned(s, id)) return 'notLearned';
    if (overload(s, events, 10, now)) return;
    const coins = 4 + skillLevel(s.cat.skills.charm) + Math.round(TRICKS[id].difficulty * 2);
    s.coins += coins;
    s.cat.fun = clamp(s.cat.fun + 5);
    s.cat.social = clamp(s.cat.social + 6);
    s.counters.tricks += 1;
    addMoodlet(s, events, 'showOff', now);
    events.push({ type: 'trick', trick: id, coins });
    addBond(s, events, 0.6, now);
    addXp(s, events, 3, now);
  });
}
