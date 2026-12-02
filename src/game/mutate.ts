import {
  ACHIEVEMENTS,
  ACHIEVEMENT_IDS,
  ITEMS,
  MOODLETS,
  TREASURES,
  TREASURE_SETS,
  bondTier,
  rollTreasure,
  setComplete,
  skillLevel,
  stageOf,
  type ItemId,
  type MoodletId,
  type SkillId,
} from './content';
import {
  clamp,
  modsOf,
  moodLevel,
  moodScore,
  moodXpFactor,
  xpToNext,
} from './rules';
import {
  DIARY_LIMIT,
  MIN,
  PET_TOLERANCE,
  PET_WARN_AT,
  type ActionResult,
  type DeniedReason,
  type DiaryEntry,
  type DiaryKind,
  type Draft,
  type GameEvent,
  type GameState,
  type Rng,
} from './types';
import { ASPIRATIONS, DAILY_ALL_POINTS, DAILY_GOAL_COINS, DAILY_GOAL_POINTS, RARITY_WEIGHT, TIER_POINTS } from './content';
import { currentTier, dailyProgress, goalDone } from './goals';

export function diary(s: GameState, kind: DiaryKind, data: DiaryEntry['data'], at: number): void {
  s.diary.push({ at, kind, data });
  if (s.diary.length > DIARY_LIMIT) s.diary.splice(0, s.diary.length - DIARY_LIMIT);
}

export function addMoodlet(s: Draft, events: GameEvent[], id: MoodletId, now: number): void {
  const minutes = (MOODLETS[id] as { minutes?: number }).minutes ?? 0;
  s.cat.moodlets = s.cat.moodlets.filter((m) => m.id !== id && m.until > now);
  s.cat.moodlets.push({ id, until: now + minutes * MIN });
  events.push({ type: 'moodlet', id });
}

export function addPoints(s: GameState, events: GameEvent[], amount: number): void {
  if (amount <= 0) return;
  s.points += amount;
  events.push({ type: 'points', amount });
}

export function checkProgress(s: GameState, events: GameEvent[], now: number): void {
  for (let guard = 0; guard < 4; guard++) {
    const cur = currentTier(s);
    if (!cur || !cur.goals.every((g) => goalDone(s, g))) break;
    const id = s.aspiration!;
    const tier = cur.tier + 1;
    s.aspirationTiers[id] = tier;
    const points = TIER_POINTS[cur.tier] ?? 0;
    s.coins += points / 5;
    events.push({ type: 'aspirationTier', id, tier, points });
    addPoints(s, events, points);
    diary(s, 'aspiration', { id, tier }, now);
    if (tier === ASPIRATIONS[id].tiers.length) {
      const trait = ASPIRATIONS[id].trait;
      if (!s.rewardTraits.includes(trait)) s.rewardTraits.push(trait);
      events.push({ type: 'aspirationDone', id, trait });
    }
  }
  let newlyDone = false;
  s.dailyGoals.forEach((g, index) => {
    if (g.done || dailyProgress(s, index) < g.n) return;
    g.done = true;
    newlyDone = true;
    s.coins += DAILY_GOAL_COINS;
    events.push({ type: 'dailyGoal', index });
    addPoints(s, events, DAILY_GOAL_POINTS);
  });
  if (newlyDone && s.dailyGoals.length > 0 && s.dailyGoals.every((g) => g.done)) {
    events.push({ type: 'dailyAll' });
    addPoints(s, events, DAILY_ALL_POINTS);
  }
}

export function findTreasure(s: Draft, events: GameEvent[], rng: Rng, now: number): void {
  let id = rollTreasure(rng);
  if (s.rewardTraits.includes('luckyPaws')) {
    const other = rollTreasure(rng);
    if (RARITY_WEIGHT[TREASURES[other].rarity] < RARITY_WEIGHT[TREASURES[id].rarity]) id = other;
  }
  const isNew = !(s.collection[id] ?? 0);
  const set = TREASURES[id].set;
  const wasComplete = setComplete(s, set);
  s.collection[id] = (s.collection[id] ?? 0) + 1;
  s.counters.treasures += 1;
  events.push({ type: 'treasure', id, isNew });
  if (isNew) {
    addMoodlet(s, events, 'treasure', now);
    diary(s, 'treasure', { id }, now);
  } else s.coins += 3;
  if (!wasComplete && setComplete(s, set)) {
    const { reward, decor } = TREASURE_SETS[set];
    s.coins += reward;
    if (!s.owned.includes(decor)) s.owned.push(decor);
    if (!s.room.furniture.includes(decor)) s.room.furniture.push(decor);
    events.push({ type: 'setComplete', set, reward });
    diary(s, 'set', { set }, now);
  }
}

export function addXp(s: Draft, events: GameEvent[], amount: number, now: number): void {
  const before = stageOf(s.cat.level);
  s.cat.xp += amount * modsOf(s).xp * moodXpFactor(moodLevel(moodScore(s, now)));
  while (s.cat.xp >= xpToNext(s.cat.level)) {
    s.cat.xp -= xpToNext(s.cat.level);
    s.cat.level += 1;
    const coins = 10 * s.cat.level;
    s.coins += coins;
    events.push({ type: 'levelUp', level: s.cat.level, coins });
    diary(s, 'levelUp', { level: s.cat.level }, now);
  }
  const after = stageOf(s.cat.level);
  if (after !== before) {
    events.push({ type: 'grewUp', stage: after });
    diary(s, 'grewUp', { stage: after }, now);
  }
}

export function addSkill(s: Draft, events: GameEvent[], skill: SkillId, amount: number, now: number): void {
  const before = skillLevel(s.cat.skills[skill]);
  s.cat.skills[skill] += amount;
  const after = skillLevel(s.cat.skills[skill]);
  if (after > before) {
    events.push({ type: 'skill', skill, level: after });
    diary(s, 'skill', { skill, level: after }, now);
  }
}

export function addBond(s: Draft, events: GameEvent[], amount: number, now: number): void {
  const before = bondTier(s.cat.bond);
  s.cat.bond = clamp(s.cat.bond + (amount > 0 ? amount * modsOf(s).bond : amount));
  const after = bondTier(s.cat.bond);
  if (after !== before && amount > 0) {
    events.push({ type: 'bond', tier: after });
    diary(s, 'bond', { tier: after }, now);
  }
}

export function checkAchievements(s: GameState, events: GameEvent[], now: number): void {
  for (const id of ACHIEVEMENT_IDS) {
    if (s.achievements.includes(id)) continue;
    const a = ACHIEVEMENTS[id];
    if (a.check(s)) {
      s.achievements.push(id);
      s.coins += a.reward;
      events.push({ type: 'achievement', id, reward: a.reward });
      diary(s, 'achievement', { id }, now);
    }
  }
}

export function act(
  state: GameState,
  now: number,
  fn: (s: Draft, events: GameEvent[]) => DeniedReason | void,
): ActionResult {
  if (!state.cat) return { state, events: [{ type: 'denied', reason: 'noCat' }] };
  const draft = structuredClone(state) as Draft;
  const events: GameEvent[] = [];
  const denied = fn(draft, events);
  if (denied) return { state, events: [{ type: 'denied', reason: denied }] };
  checkAchievements(draft, events, now);
  checkProgress(draft, events, now);
  return { state: draft, events };
}

export function overload(s: Draft, events: GameEvent[], step: number, now: number): boolean {
  const cat = s.cat;
  const tolerance = PET_TOLERANCE * modsOf(s).petTolerance;
  const before = cat.feelings.petMeter;
  cat.feelings.petMeter = clamp(before + step);
  if (cat.feelings.annoyance >= 50 || cat.feelings.petMeter > tolerance) {
    cat.feelings.annoyance = clamp(Math.max(cat.feelings.annoyance + 25, 60));
    cat.fun = clamp(cat.fun - 3);
    s.counters.hissed += 1;
    addMoodlet(s, events, 'overpetted', now);
    events.push({ type: 'hiss' });
    if (s.counters.hissed === 1) diary(s, 'hiss', {}, now);
    return true;
  }
  if (before <= tolerance * PET_WARN_AT && cat.feelings.petMeter > tolerance * PET_WARN_AT) events.push({ type: 'warn' });
  return false;
}

export function applyItem(s: Draft, id: ItemId): void {
  const kind = ITEMS[id].kind;
  if (kind === 'wallpaper') s.room.wallpaper = id;
  else if (kind === 'furniture') {
    if (!s.room.furniture.includes(id)) s.room.furniture.push(id);
  } else s.cat.outfit[kind] = id;
}
