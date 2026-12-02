import {
  ACTIVITIES,
  FOODS,
  INTERACTIONS,
  type ActivityId,
  type FoodId,
  type InteractionId,
} from '../content';
import {
  act,
  addBond,
  addMoodlet,
  addSkill,
  addXp,
  diary,
  overload,
} from '../mutate';
import {
  clamp,
  modsOf,
  moodOf,
} from '../rules';
import {
  PET_METER_STEP,
  type ActionResult,
  type GameState,
  type Rng,
  type StatKey,
} from '../types';
import {
  grantWishes,
} from '../wishes';

export function feed(state: GameState, foodId: FoodId, now: number): ActionResult {
  return act(state, now, (s, events) => {
    if (s.adventure) return 'away';
    const food = FOODS[foodId];
    if (s.cat.asleep) return 'asleep';
    if (s.cat.level < food.level) return 'locked';
    if (s.cat.hunger >= 95) return 'full';
    if (s.coins < food.price) return 'noCoins';
    const mods = modsOf(s);
    const favorite = foodId === s.cat.favoriteFood;
    s.coins -= food.price;
    s.cat.hunger = clamp(s.cat.hunger + food.hunger);
    s.cat.energy = clamp(s.cat.energy + food.energy);
    s.cat.fun = clamp(s.cat.fun + food.fun * mods.foodJoy * (favorite ? 2 : 1));
    s.cat.bladder = clamp(s.cat.bladder - 6);
    if (foodId === 'catnip') {
      s.cat.feelings.excitement = clamp(s.cat.feelings.excitement + 80);
      addMoodlet(s, events, 'catnip', now);
    }
    s.counters.fed += 1;
    if (favorite) {
      const first = !s.cat.favoriteKnown;
      s.cat.favoriteKnown = true;
      s.cat.feelings.excitement = clamp(s.cat.feelings.excitement + 40);
      addMoodlet(s, events, 'favoriteMeal', now);
      events.push({ type: 'favorite', food: foodId, first });
      if (first) diary(s, 'favorite', { food: foodId }, now);
    } else if (s.cat.hunger >= 90) addMoodlet(s, events, 'wellFed', now);
    addBond(s, events, favorite ? 2 : 1, now);
    addXp(s, events, 4, now);
    grantWishes(s, events, { kind: 'eat', target: foodId }, now);
  });
}

export function pet(state: GameState, now: number): ActionResult {
  return act(state, now, (s, events) => {
    if (s.adventure) return 'away';
    const cat = s.cat;
    s.counters.petted += 1;
    if (cat.asleep) {
      cat.fun = clamp(cat.fun + 1);
      events.push({ type: 'purr' });
      return;
    }
    if (cat.feelings.annoyance >= 50) return 'grumpy';
    if (overload(s, events, PET_METER_STEP, now)) return;
    const mods = modsOf(s);
    cat.fun = clamp(cat.fun + 4 * mods.petJoy);
    cat.social = clamp(cat.social + 3 * mods.petJoy);
    cat.feelings.boredom = clamp(cat.feelings.boredom - 3);
    events.push({ type: 'purr' });
    addBond(s, events, 0.4, now);
    if (s.counters.petted % 3 === 0) addSkill(s, events, 'charm', 1, now);
    if (s.counters.petted % 5 === 0) addXp(s, events, 1, now);
  });
}

export function interact(state: GameState, id: InteractionId, now: number, rng: Rng = Math.random): ActionResult {
  return act(state, now, (s, events) => {
    if (s.adventure) return 'away';
    const cat = s.cat;
    const it = INTERACTIONS[id] as (typeof INTERACTIONS)[InteractionId] & { price?: number; needEnergy?: number };
    if (cat.asleep) return 'asleep';
    if (it.meter && cat.feelings.annoyance >= 50) return 'grumpy';
    if (it.price && s.coins < it.price) return 'noCoins';
    if (it.needEnergy && cat.energy < it.needEnergy) return 'tooTired';
    if (it.price) s.coins -= it.price;
    s.counters.interactions += 1;
    if (it.meter && overload(s, events, it.meter, now)) return;
    if (id === 'bellyRub') {
      const chance =
        0.35 +
        (cat.traits.includes('cuddly') ? 0.4 : 0) -
        (cat.traits.includes('sassy') ? 0.25 : 0) +
        cat.bond / 200;
      if (rng() >= chance) {
        cat.feelings.annoyance = clamp(cat.feelings.annoyance + 55);
        cat.social = clamp(cat.social + 2);
        addMoodlet(s, events, 'betrayed', now);
        events.push({ type: 'scratch' });
        return;
      }
      addMoodlet(s, events, 'bellyRub', now);
    }
    const mods = modsOf(s);
    for (const [k, v] of Object.entries(it.effects) as [StatKey, number][]) {
      const boost = v > 0 && (k === 'fun' || k === 'social') ? mods.petJoy : 1;
      cat[k] = clamp(cat[k] + v * boost);
    }
    if (id === 'yarn') cat.feelings.boredom = clamp(cat.feelings.boredom - 30);
    if (id === 'laser') {
      cat.feelings.boredom = clamp(cat.feelings.boredom - 20);
      cat.feelings.excitement = clamp(cat.feelings.excitement + 25);
      if (!cat.moodlets.some((m) => m.id === 'redDot' && m.until > now)) addMoodlet(s, events, 'redDot', now);
    }
    events.push({ type: 'interact', id });
    addBond(s, events, it.bond, now);
    addSkill(s, events, 'charm', 2, now);
    addXp(s, events, 2, now);
    grantWishes(s, events, { kind: 'interact', target: id }, now);
  });
}

export function wash(state: GameState, now: number): ActionResult {
  return act(state, now, (s, events) => {
    if (s.adventure) return 'away';
    if (s.cat.asleep) return 'asleep';
    const penalty = modsOf(s).washPenalty;
    s.cat.hygiene = clamp(s.cat.hygiene + 50);
    s.cat.fun = clamp(s.cat.fun - 8 * penalty);
    s.cat.feelings.annoyance = clamp(s.cat.feelings.annoyance + 30 * penalty);
    s.counters.washed += 1;
    addMoodlet(s, events, s.cat.traits.includes('neat') ? 'squeaky' : 'wetFur', now);
    addXp(s, events, 3, now);
    grantWishes(s, events, { kind: 'clean' }, now);
  });
}

export function cleanLitter(state: GameState, now: number): ActionResult {
  return act(state, now, (s, events) => {
    if (s.room.litter === 0 && !s.room.puddle) return 'clean';
    s.room.litter = 0;
    s.room.puddle = false;
    addXp(s, events, 2, now);
    grantWishes(s, events, { kind: 'clean' }, now);
  });
}

export function toggleSleep(state: GameState, now: number): ActionResult {
  return act(state, now, (s, events) => {
    if (s.adventure) return 'away';
    if (s.cat.asleep) {
      s.cat.asleep = false;
      return;
    }
    if (s.cat.energy > 80) return 'notSleepy';
    s.cat.asleep = true;
    grantWishes(s, events, { kind: 'nap' }, now);
  });
}

export function takePhoto(state: GameState, now: number): ActionResult {
  return act(state, now, (s, events) => {
    if (s.adventure) return 'away';
    const mood = moodOf(s.cat);
    const isNew = !s.album[mood];
    s.album[mood] = now;
    s.counters.photos += 1;
    events.push({ type: 'photo', mood, isNew });
    if (isNew) addXp(s, events, 6, now);
  });
}

export function doActivity(state: GameState, id: ActivityId, now: number): ActionResult {
  return act(state, now, (s, events) => {
    if (s.adventure) return 'away';
    const a = ACTIVITIES[id];
    if (s.cat.asleep) return 'asleep';
    if (s.cat.moodlets.some((m) => m.id === a.moodlet && m.until > now)) return 'again';
    if (id === 'box' && s.room.boxUntil <= now) return 'notOwned';
    for (const [k, v] of Object.entries(a.effects) as [StatKey, number][]) s.cat[k] = clamp(s.cat[k] + v);
    s.cat.feelings.boredom = clamp(s.cat.feelings.boredom - 15);
    addMoodlet(s, events, a.moodlet, now);
    events.push({ type: 'activity', id });
  });
}
