import {
  ADVENTURES,
  ASPIRATIONS,
  DAILY_GOAL_POOL,
  NEIGHBORS,
  NEIGHBOR_IDS,
  POTIONS,
  REWARD_TRAITS,
  SOCIALS,
  STORIES_PER_OUTCOME,
  compatibility,
  friendTier,
  skillLevel,
  type AdventureId,
  type AdventureOutcome,
  type AspirationId,
  type NeighborId,
  type PotionId,
  type RewardTraitId,
  type SocialId,
  type TreasureId,
} from '../content';
import { act, addBond, addMoodlet, addSkill, addXp, diary, findTreasure } from '../mutate';
import { clamp, moodLevel, moodScore } from '../rules';
import {
  GIFT_COINS,
  MIN,
  VISIT_MINUTES,
  type ActionResult,
  type DailyGoal,
  type Draft,
  type GameEvent,
  type GameState,
  type Rng,
} from '../types';

export function chooseAspiration(state: GameState, id: AspirationId, now: number): ActionResult {
  return act(state, now, (s) => {
    if (!(id in ASPIRATIONS)) return 'locked';
    s.aspiration = id;
  });
}

export function buyReward(state: GameState, id: RewardTraitId, now: number): ActionResult {
  return act(state, now, (s, events) => {
    const price = REWARD_TRAITS[id].price;
    if (price === null) return 'locked';
    if (s.rewardTraits.includes(id)) return 'alreadyOwned';
    if (s.points < price) return 'noPoints';
    s.points -= price;
    s.rewardTraits.push(id);
    events.push({ type: 'reward', id });
  });
}

export function usePotion(state: GameState, id: PotionId, now: number): ActionResult {
  return act(state, now, (s, events) => {
    if (s.adventure) return 'away';
    const price = POTIONS[id].price;
    if (s.points < price) return 'noPoints';
    s.points -= price;
    const cat = s.cat;
    if (id === 'refresh') {
      cat.hunger = clamp(cat.hunger + 40);
      cat.fun = clamp(cat.fun + 40);
      cat.energy = clamp(cat.energy + 40);
      cat.hygiene = clamp(cat.hygiene + 40);
      cat.social = clamp(cat.social + 40);
      cat.bladder = clamp(cat.bladder + 40);
      cat.asleep = false;
    } else {
      cat.feelings.excitement = 100;
      cat.feelings.annoyance = 0;
      addMoodlet(s, events, 'potionRush', now);
    }
    events.push({ type: 'potion', id });
  });
}

export function startAdventure(state: GameState, id: AdventureId, now: number): ActionResult {
  return act(state, now, (s, events) => {
    const a = ADVENTURES[id];
    const cat = s.cat;
    if (s.adventure) return 'busy';
    if (cat.asleep) return 'asleep';
    if (cat.level < a.level) return 'locked';
    if (cat.energy < a.energy) return 'tooTired';
    if (moodLevel(moodScore(s, now)) === 'miserable') return 'moody';
    cat.energy = clamp(cat.energy - a.energy);
    s.adventure = { id, startedAt: now, endsAt: now + a.minutes * MIN };
    if (s.visitor) {
      events.push({ type: 'visitorLeft', id: s.visitor.id });
      s.visitor = null;
    }
    events.push({ type: 'adventureStart', id });
  });
}

export function adventureOdds(s: GameState, id: AdventureId): number {
  const cat = s.cat!;
  const a = ADVENTURES[id];
  let odds = 0.6 + skillLevel(cat.skills.agility) * 0.03 + skillLevel(cat.skills.hunting) * 0.02 - a.difficulty;
  if (cat.traits.includes('curious')) odds += 0.08;
  if (s.rewardTraits.includes('wanderer')) odds += 0.1;
  if (cat.hunger < 30) odds -= 0.15;
  if (cat.energy < 20) odds -= 0.15;
  return Math.max(0.15, Math.min(0.95, odds));
}

export function resolveAdventure(s: Draft, events: GameEvent[], rng: Rng, now: number): void {
  const trip = s.adventure;
  if (!trip) return;
  const a = ADVENTURES[trip.id];
  const cat = s.cat;
  const odds = adventureOdds(s, trip.id);
  const roll = rng();
  const outcome: AdventureOutcome = roll < odds * 0.4 ? 'great' : roll < odds ? 'good' : roll < odds + 0.25 ? 'meh' : 'bad';
  const factor = { great: 1.4, good: 1, meh: 0.5, bad: 0.2 }[outcome];
  const coins = Math.round((a.coins[0] + rng() * (a.coins[1] - a.coins[0])) * factor);
  s.coins += coins;
  const finds = { great: a.treasures + 1, good: a.treasures, meh: rng() < 0.5 ? 1 : 0, bad: 0 }[outcome];
  const before = events.length;
  for (let i = 0; i < finds; i++) findTreasure(s, events, rng, now);
  const treasures = events
    .slice(before)
    .filter((e): e is Extract<GameEvent, { type: 'treasure' }> => e.type === 'treasure')
    .map((e) => e.id as TreasureId);
  if (outcome === 'great' || outcome === 'good') {
    cat.fun = clamp(cat.fun + 15);
    addMoodlet(s, events, 'adventurer', now);
  } else if (outcome === 'bad') {
    cat.hygiene = clamp(cat.hygiene - 30);
    cat.fun = clamp(cat.fun - 10);
    addMoodlet(s, events, 'scared', now);
  }
  cat.hunger = clamp(cat.hunger - 10);
  cat.feelings.boredom = 0;
  s.counters.adventures += 1;
  s.adventure = null;
  const story = Math.floor(rng() * STORIES_PER_OUTCOME);
  events.push({ type: 'adventureBack', id: trip.id, outcome, coins, treasures, story });
  diary(s, 'adventure', { id: trip.id, outcome }, now);
  addSkill(s, events, 'agility', Math.round(a.minutes / 10), now);
  addSkill(s, events, 'hunting', Math.round(a.minutes / 15), now);
  addXp(s, events, 6 + a.minutes / 4, now);
}

export function spawnVisitor(s: Draft, events: GameEvent[], rng: Rng, now: number, id?: NeighborId): void {
  const pool = NEIGHBOR_IDS.flatMap((n) => ((s.friends[n] ?? 0) >= 30 ? [n, n, n] : [n]));
  const who = id ?? pool[Math.floor(rng() * pool.length)];
  const first = s.friends[who] === undefined;
  if (first) s.friends[who] = 0;
  s.visitor = { id: who, until: now + VISIT_MINUTES * MIN };
  events.push({ type: 'visitor', id: who, first });
}

export function inviteFriend(state: GameState, id: NeighborId, now: number): ActionResult {
  return act(state, now, (s, events) => {
    if (s.visitor || s.adventure) return 'busy';
    if ((s.friends[id] ?? 0) < 30) return 'notFriend';
    spawnVisitor(s, events, Math.random, now, id);
  });
}

export function socialize(state: GameState, action: SocialId, now: number, rng: Rng = Math.random): ActionResult {
  return act(state, now, (s, events) => {
    const visit = s.visitor;
    const cat = s.cat;
    if (!visit) return 'notOwned';
    if (s.adventure) return 'away';
    if (cat.asleep) return 'asleep';
    const social = SOCIALS[action];
    if (social.price && s.coins < social.price) return 'noCoins';
    if (social.price) s.coins -= social.price;
    const neighbor = NEIGHBORS[visit.id];
    const current = s.friends[visit.id] ?? 0;
    const compat = compatibility(cat.traits, neighbor.trait);
    let accepted = true;
    let delta = social.friendship;
    if (action !== 'hiss') {
      const chance = 0.5 + current / 200 + (compat - 1) * 0.6 + skillLevel(cat.skills.charm) * 0.04;
      accepted = rng() < Math.max(0.15, Math.min(0.95, chance));
      delta = accepted ? Math.round(social.friendship * compat) : -3;
    }
    const next = clamp(current + delta, -100, 100);
    s.friends[visit.id] = next;
    s.counters.socials += 1;
    if (accepted && action !== 'hiss') {
      cat.social = clamp(cat.social + 12);
      if (action === 'play') cat.fun = clamp(cat.fun + 10);
      if (action === 'groom') cat.hygiene = clamp(cat.hygiene + 10);
      if (action === 'share') cat.hunger = clamp(cat.hunger + 6);
      addMoodlet(s, events, 'friendVisit', now);
      addSkill(s, events, 'charm', 2, now);
      addBond(s, events, 0.3, now);
    } else if (action !== 'hiss') addMoodlet(s, events, 'rejected', now);
    else cat.feelings.annoyance = clamp(cat.feelings.annoyance - 20);
    events.push({ type: 'social', id: visit.id, action, delta, accepted });
    const before = friendTier(current);
    const after = friendTier(next);
    if (before !== after && next > current) {
      events.push({ type: 'friendTier', id: visit.id, tier: after });
      diary(s, 'friend', { id: visit.id, tier: after }, now);
    }
    if (next <= -30) {
      events.push({ type: 'visitorLeft', id: visit.id });
      s.visitor = null;
    }
    addXp(s, events, 2, now);
  });
}

export function makeDailyGoals(counters: GameState['counters'], rng: Rng): DailyGoal[] {
  const pool = [...DAILY_GOAL_POOL];
  const goals: DailyGoal[] = [];
  while (goals.length < 3 && pool.length) {
    const [def] = pool.splice(Math.floor(rng() * pool.length), 1);
    goals.push({ key: def.key, n: def.n, emoji: def.emoji, start: counters[def.key], done: false });
  }
  return goals;
}

export interface RemoteVisit {
  guestName: string;
  action: 'pet' | 'gift' | 'note';
  message: string | null;
}

export function receiveVisits(state: GameState, visits: RemoteVisit[], now: number): ActionResult {
  return act(state, now, (s, events) => {
    if (!visits.length) return 'clean';
    const gifts = visits.filter((v) => v.action === 'gift').length;
    s.coins += gifts * GIFT_COINS;
    s.cat.social = clamp(s.cat.social + Math.min(30, visits.length * 6));
    s.cat.fun = clamp(s.cat.fun + Math.min(15, visits.length * 3));
    addMoodlet(s, events, 'visited', now);
    const names = [...new Set(visits.map((v) => v.guestName))];
    for (const v of visits.slice(-5)) diary(s, 'guest', { name: v.guestName, action: v.action, message: v.message ?? '' }, now);
    events.push({ type: 'guests', count: visits.length, gifts, names });
  });
}

export function giveGift(state: GameState, now: number): ActionResult {
  return act(state, now, (s) => {
    if (s.coins < GIFT_COINS) return 'noCoins';
    s.coins -= GIFT_COINS;
  });
}
