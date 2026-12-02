import {
  addMoodlet,
  checkAchievements,
  diary,
  findTreasure,
} from './mutate';
import {
  clamp,
  modsOf,
} from './rules';
import {
  BOREDOM_PER_MIN,
  DECAY_PER_MIN,
  DOZE_ENERGY,
  EVENT_CHANCE_PER_MIN,
  FEELING_FADE_PER_MIN,
  GIFT_CHANCE_PER_MIN,
  LITTER_FULL,
  MAX_CATCH_UP_MIN,
  MAX_WISHES,
  MIN,
  SLEEP_ENERGY_PER_MIN,
  TREASURE_CHANCE_PER_MIN,
  type ActionResult,
  type Draft,
  type GameEvent,
  type GameState,
  type Rng,
  type StatKey,
  type Wish,
} from './types';
import {
  makeWish,
} from './wishes';
import { resolveAdventure, spawnVisitor } from './actions/life';
import { checkProgress } from './mutate';
import { moodLevel, moodScore } from './rules';
import { JOY_POINTS_PER_MIN, VISIT_CHANCE_PER_MIN } from './types';

export function tick(state: GameState, now: number, rng: Rng = Math.random): ActionResult {
  if (!state.cat) return { state: { ...state, lastTick: now }, events: [] };
  const minutes = Math.min(Math.max(0, (now - state.lastTick) / MIN), MAX_CATCH_UP_MIN);
  const draft = structuredClone(state) as Draft;
  const events: GameEvent[] = [];
  const cat = draft.cat;
  const f = cat.feelings;
  const mods = modsOf(draft);
  const slow = cat.asleep ? 0.5 : 1;
  const neglected = cat.hunger < 25 || cat.hygiene < 25 ? 2 : 1;
  const smelly = draft.room.litter >= 3 ? 1.5 : 1;
  const decay = (k: StatKey): number => DECAY_PER_MIN[k] * mods.decay[k] * minutes * slow;

  cat.hunger = clamp(cat.hunger - decay('hunger'));
  cat.hygiene = clamp(cat.hygiene - decay('hygiene') * smelly);
  cat.fun = clamp(cat.fun - decay('fun') * neglected);
  cat.social = clamp(cat.social - decay('social'));
  cat.bladder = clamp(cat.bladder - decay('bladder'));

  f.annoyance = clamp(f.annoyance - FEELING_FADE_PER_MIN.annoyance * minutes);
  f.excitement = clamp(f.excitement - FEELING_FADE_PER_MIN.excitement * minutes);
  f.petMeter = clamp(f.petMeter - FEELING_FADE_PER_MIN.petMeter * minutes);
  if (!cat.asleep) f.boredom = clamp(f.boredom + BOREDOM_PER_MIN * mods.boredom * minutes);
  if (cat.fun < 30 || cat.social < 15) cat.bond = clamp(cat.bond - 0.1 * minutes);
  cat.moodlets = cat.moodlets.filter((m) => m.until > now);
  const away = draft.adventure !== null;

  if (cat.asleep) {
    cat.energy = clamp(cat.energy + SLEEP_ENERGY_PER_MIN * mods.sleepRate * minutes);
    if (cat.energy >= 100) {
      cat.asleep = false;
      events.push({ type: 'wokeUp' });
      addMoodlet(draft, events, 'wellRested', now);
    }
  } else {
    cat.energy = clamp(cat.energy - decay('energy'));
    if (cat.energy < DOZE_ENERGY && !away) {
      cat.asleep = true;
      events.push({ type: 'fellAsleep' });
    }
  }

  if (away && cat.bladder < 18) cat.bladder = 100;
  else if (cat.bladder < 18 && (!cat.asleep || cat.bladder < 4)) {
    cat.bladder = 100;
    if (draft.room.litter >= LITTER_FULL) {
      draft.room.puddle = true;
      cat.hygiene = clamp(cat.hygiene - 10);
      addMoodlet(draft, events, 'accident', now);
      events.push({ type: 'accident' });
      diary(draft, 'accident', {}, now);
    } else {
      draft.room.litter += 1;
      events.push({ type: 'litter' });
    }
  }

  if (!cat.asleep && !away && minutes > 0) {
    if (cat.bond >= 55 && cat.fun >= 60 && rng() < 1 - (1 - GIFT_CHANCE_PER_MIN) ** minutes) {
      const coins = 5 + Math.floor(rng() * 11);
      draft.coins += coins;
      draft.counters.gifts += 1;
      events.push({ type: 'gift', coins });
      diary(draft, 'gift', { coins }, now);
      findTreasure(draft, events, rng, now);
    }
    if (rng() < 1 - (1 - EVENT_CHANCE_PER_MIN) ** minutes) {
      if (rng() < 0.5 || draft.room.boxUntil > now) {
        cat.fun = clamp(cat.fun + 8);
        f.excitement = clamp(f.excitement + 40);
        addMoodlet(draft, events, 'birdWatch', now);
        events.push({ type: 'bird' });
        diary(draft, 'bird', {}, now);
      } else {
        draft.room.boxUntil = now + 90 * MIN;
        cat.fun = clamp(cat.fun + 12);
        addMoodlet(draft, events, 'boxFort', now);
        events.push({ type: 'box' });
        diary(draft, 'box', {}, now);
        findTreasure(draft, events, rng, now);
      }
    }
    if (cat.fun >= 30 && rng() < 1 - (1 - TREASURE_CHANCE_PER_MIN * (cat.traits.includes('curious') ? 1.6 : 1)) ** minutes) {
      findTreasure(draft, events, rng, now);
    }
  }

  draft.wishes = draft.wishes.filter((w) => w.until > now);
  if (draft.wishes.length < MAX_WISHES && now >= draft.nextWishAt) {
    const wish = makeWish(draft, now, rng);
    if (wish) {
      const full: Wish = { ...wish, id: ++draft.wishSeq };
      draft.wishes.push(full);
      events.push({ type: 'wish', wish: full });
    }
    draft.nextWishAt = now + (3 + Math.floor(rng() * 5)) * MIN;
  }

  if (draft.adventure && now >= draft.adventure.endsAt) resolveAdventure(draft, events, rng, now);
  if (draft.visitor && now >= draft.visitor.until) {
    events.push({ type: 'visitorLeft', id: draft.visitor.id });
    draft.visitor = null;
  } else if (!draft.visitor && !draft.adventure && !cat.asleep && minutes > 0 && rng() < 1 - (1 - VISIT_CHANCE_PER_MIN) ** minutes) {
    spawnVisitor(draft, events, rng, now);
  }
  const level = moodLevel(moodScore(draft, now));
  if (level === 'joyful' || level === 'ecstatic') draft.points += JOY_POINTS_PER_MIN * minutes;

  draft.lastTick = now;
  checkAchievements(draft, events, now);
  checkProgress(draft, events, now);
  return { state: draft, events };
}
