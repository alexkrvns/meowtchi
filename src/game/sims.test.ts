import { describe, expect, it } from 'vitest';
import { skillLevel, skillXpFor, stageOf } from './content';
import {
  adopt,
  buy,
  cleanLitter,
  createInitialState,
  feed,
  finishGame,
  gameCoins,
  interact,
  makeWish,
  moodLevel,
  moodScore,
  moodletsOf,
  tick,
  toggleSleep,
  wash,
  type AdoptOptions,
  type GameState,
  type Wish,
} from '.';

const T0 = new Date(2026, 11, 1, 12, 0, 0).getTime();
const MIN = 60_000;
const never = (): number => 0.999;
const always = (): number => 0;

function game(opts: Partial<AdoptOptions> = {}): GameState {
  return adopt(createInitialState(T0), { name: 'Pixel', sex: 'boy', fur: 'ginger', eyes: 'green', traits: [], ...opts }, T0, () => 0.3);
}
const withCat = (s: GameState, patch: Partial<NonNullable<GameState['cat']>>): GameState => ({ ...s, cat: { ...s.cat!, ...patch } });
const wish = (s: GameState, w: Omit<Wish, 'id' | 'until' | 'reward'>): GameState => ({
  ...s,
  wishes: [{ id: 1, until: T0 + 60 * MIN, reward: 20, ...w }],
});

describe('moodlets and mood', () => {
  it('a bath leaves the cat with wet fur, neat cats feel squeaky clean', () => {
    expect(moodletsOf(wash(game(), T0).state, T0).map((m) => m.id)).toContain('wetFur');
    expect(moodletsOf(wash(game({ traits: ['neat'] }), T0).state, T0).map((m) => m.id)).toContain('squeaky');
  });

  it('moodlets expire', () => {
    const s = wash(game(), T0).state;
    expect(moodletsOf(s, T0 + 11 * MIN).some((m) => m.id === 'wetFur')).toBe(false);
  });

  it('derives moodlets from the situation', () => {
    const s = withCat(game(), { social: 5, bladder: 10 });
    const ids = moodletsOf(s, T0).map((m) => m.id);
    expect(ids).toEqual(expect.arrayContaining(['lonely', 'mustGo']));
  });

  it('mood score follows needs and moodlets', () => {
    const great = withCat(game(), { hunger: 100, fun: 100, energy: 100, hygiene: 100, social: 100, bladder: 100 });
    const awful = withCat(game(), { hunger: 5, fun: 5, energy: 5, hygiene: 5, social: 5, bladder: 5 });
    expect(moodLevel(moodScore(great, T0))).toMatch(/joyful|ecstatic/);
    expect(moodLevel(moodScore(awful, T0))).toBe('miserable');
  });
});

describe('wishes', () => {
  it('appear over time', () => {
    const r = tick(game(), T0 + 2 * MIN, () => 0.4);
    expect(r.state.wishes.length).toBe(1);
    expect(r.events.some((e) => e.type === 'wish')).toBe(true);
  });

  it('granting a wish pays coins and adds a moodlet', () => {
    const s = wish(withCat({ ...game(), coins: 100 }, { hunger: 20 }), { kind: 'eat', target: 'cream' });
    const r = feed(s, 'cream', T0);
    expect(r.events.some((e) => e.type === 'wishGranted')).toBe(true);
    expect(r.state.wishes).toHaveLength(0);
    expect(r.state.coins).toBe(100 - 15 + 20 + 10);
    expect(r.state.counters.wishes).toBe(1);
  });

  it('score wishes need the target score', () => {
    const s = wish(game(), { kind: 'score', target: 'fishRain', n: 10 });
    expect(finishGame(s, 'fishRain', { score: 5, caught: 5 }, T0).state.wishes).toHaveLength(1);
    expect(finishGame(s, 'fishRain', { score: 12, caught: 12 }, T0).state.wishes).toHaveLength(0);
  });

  it('buy wishes match the item kind', () => {
    const s = wish({ ...game(), coins: 100 }, { kind: 'buy', target: 'neck' });
    expect(buy(s, 'bell', T0).state.wishes).toHaveLength(0);
  });

  it('never makes duplicate wishes', () => {
    let s = game();
    for (let i = 0; i < 3; i++) {
      const w = makeWish(s, T0, Math.random);
      if (w) s = { ...s, wishes: [...s.wishes, { ...w, id: i }] };
    }
    const keys = s.wishes.map((w) => `${w.kind}:${w.target}`);
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe('litter box', () => {
  it('the cat uses it on its own', () => {
    const r = tick(withCat(game(), { bladder: 17 }), T0 + 1000, never);
    expect(r.state.cat!.bladder).toBe(100);
    expect(r.state.room.litter).toBe(1);
    expect(r.events).toContainEqual({ type: 'litter' });
  });

  it('a full box leads to an accident', () => {
    const s = withCat(game(), { bladder: 10 });
    s.room.litter = 5;
    const r = tick(s, T0 + 1000, never);
    expect(r.state.room.puddle).toBe(true);
    expect(r.events).toContainEqual({ type: 'accident' });
  });

  it('cleaning resets it', () => {
    const s = game();
    s.room.litter = 4;
    s.room.puddle = true;
    const r = cleanLitter(s, T0).state;
    expect(r.room).toMatchObject({ litter: 0, puddle: false });
    expect(cleanLitter(r, T0).events[0]).toMatchObject({ reason: 'clean' });
  });
});

describe('interactions', () => {
  it('talking fills the social need', () => {
    const s = withCat(game(), { social: 30 });
    expect(interact(s, 'talk', T0).state.cat!.social).toBe(45);
  });

  it('treats cost coins', () => {
    expect(interact({ ...game(), coins: 0 }, 'treat', T0).events[0]).toMatchObject({ reason: 'noCoins' });
  });

  it('belly rubs are a gamble', () => {
    const lucky = interact(game(), 'bellyRub', T0, always);
    const unlucky = interact(game(), 'bellyRub', T0, never);
    expect(lucky.events).toContainEqual({ type: 'interact', id: 'bellyRub' });
    expect(unlucky.events).toContainEqual({ type: 'scratch' });
    expect(unlucky.state.cat!.feelings.annoyance).toBeGreaterThanOrEqual(50);
  });

  it('cannot interact with a sleeping cat', () => {
    expect(interact(withCat(game(), { asleep: true }), 'talk', T0).events[0]).toMatchObject({ reason: 'asleep' });
  });
});

describe('skills and growing up', () => {
  it('levels skills with growing thresholds', () => {
    expect(skillXpFor(1)).toBe(10);
    expect(skillLevel(9)).toBe(0);
    expect(skillLevel(10)).toBe(1);
    expect(skillLevel(10_000)).toBe(10);
  });

  it('games train the matching skill and skill boosts coins', () => {
    const r = finishGame(game(), 'memory', { score: 20, caught: 8, won: true }, T0);
    expect(r.state.cat!.skills.smarts).toBe(13);
    expect(r.events).toContainEqual({ type: 'skill', skill: 'smarts', level: 1 });
    expect(gameCoins(r.state.cat!, 'memory', 20)).toBe(21);
  });

  it('kittens grow up', () => {
    expect(stageOf(1)).toBe('kitten');
    expect(stageOf(3)).toBe('junior');
    expect(stageOf(6)).toBe('adult');
    const r = finishGame(game(), 'mouseHunt', { score: 150, caught: 0 }, T0);
    expect(r.events.some((e) => e.type === 'grewUp')).toBe(true);
  });
});

describe('life events', () => {
  it('a bird or a box can show up', () => {
    let rolls = [0, 0.9];
    const box = tick(game(), T0 + MIN, () => rolls.shift() ?? 0.999);
    expect(box.events).toContainEqual({ type: 'box' });
    expect(box.state.room.boxUntil).toBeGreaterThan(T0);
    rolls = [0, 0.1];
    const bird = tick(game(), T0 + MIN, () => rolls.shift() ?? 0.999);
    expect(bird.events).toContainEqual({ type: 'bird' });
  });

  it('waking up naturally feels great', () => {
    const s = toggleSleep(withCat(game(), { energy: 70 }), T0).state;
    const r = tick(s, T0 + 10 * MIN, never);
    expect(r.events).toContainEqual({ type: 'wokeUp' });
    expect(moodletsOf(r.state, T0 + 10 * MIN).map((m) => m.id)).toContain('wellRested');
  });
});

describe('collections, photos, tricks and activities', () => {
  it('rolls treasures by rarity weight', async () => {
    const { rollTreasure, TREASURES } = await import('./content');
    const counts = { common: 0, rare: 0, legendary: 0 };
    let seed = 1;
    const rng = (): number => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 4000; i++) counts[TREASURES[rollTreasure(rng)].rarity]++;
    expect(counts.common).toBeGreaterThan(counts.rare);
    expect(counts.rare).toBeGreaterThan(counts.legendary);
    expect(counts.legendary).toBeGreaterThan(0);
  });

  it('finds treasures while exploring and completing a set unlocks decor', async () => {
    const { treasuresOf } = await import('./content');
    const s = game();
    for (const id of treasuresOf('nature').slice(1)) s.collection[id] = 1;
    const rolls = [0.99, 0, 0.27];
    const r = tick(s, T0 + MIN, () => rolls.shift() ?? 0.999);
    const found = r.events.find((e) => e.type === 'treasure');
    expect(found).toBeDefined();
    if (r.state.collection.leaf) {
      expect(r.events.some((e) => e.type === 'setComplete')).toBe(true);
      expect(r.state.owned).toContain('terrarium');
      expect(r.state.room.furniture).toContain('terrarium');
    }
  });

  it('collection decor cannot be bought', () => {
    expect(buy({ ...game(), coins: 999 }, 'disco', T0).events[0]).toMatchObject({ reason: 'locked' });
  });

  it('photos fill the mood album once per mood', async () => {
    const { takePhoto } = await import('.');
    const first = takePhoto(game(), T0);
    expect(first.events[0]).toMatchObject({ type: 'photo', isNew: true });
    const again = takePhoto(first.state, T0 + 1);
    expect(again.events[0]).toMatchObject({ type: 'photo', isNew: false });
    expect(Object.keys(again.state.album)).toHaveLength(1);
  });

  it('practice teaches tricks, learned tricks pay when performed', async () => {
    const { practiceTrick, performTrick } = await import('.');
    let s = withCat(game(), { energy: 100 });
    expect(performTrick(s, 'spin', T0).events[0]).toMatchObject({ reason: 'notLearned' });
    let learned = false;
    for (let i = 0; i < 6 && !learned; i++) {
      const r = practiceTrick(withCat(s, { energy: 100, feelings: { ...s.cat!.feelings, petMeter: 0 } }), 'spin', T0, always);
      s = r.state;
      learned = r.events.some((e) => e.type === 'trickLearned');
    }
    expect(learned).toBe(true);
    const shown = performTrick(s, 'spin', T0);
    expect(shown.events.some((e) => e.type === 'trick')).toBe(true);
    expect(shown.state.coins).toBeGreaterThan(s.coins);
    expect(practiceTrick(game(), 'dance', T0).events[0]).toMatchObject({ reason: 'locked' });
  });

  it('room activities give moodlets with a cooldown', async () => {
    const { doActivity } = await import('.');
    const r = doActivity(game(), 'sunbeam', T0);
    expect(r.events).toContainEqual({ type: 'activity', id: 'sunbeam' });
    expect(doActivity(r.state, 'sunbeam', T0 + 1000).events[0]).toMatchObject({ reason: 'again' });
    expect(doActivity(game(), 'box', T0).events[0]).toMatchObject({ reason: 'notOwned' });
  });
});

describe('consequences', () => {
  it('an exhausted cat dozes off on its own', () => {
    const r = tick(withCat(game(), { energy: 12.1 }), T0 + MIN, never);
    expect(r.state.cat!.asleep).toBe(true);
    expect(r.events).toContainEqual({ type: 'fellAsleep' });
  });

  it('a miserable cat refuses games and tricks', async () => {
    const { canPlay, practiceTrick } = await import('.');
    const sad = withCat(game(), { hunger: 5, fun: 5, energy: 40, hygiene: 5, social: 5, bladder: 30 });
    expect(canPlay(sad, T0)).toBe('moody');
    expect(practiceTrick(sad, 'spin', T0).events[0]).toMatchObject({ reason: 'moody' });
  });

  it('a joyful cat earns a coin bonus', async () => {
    const { gameReward } = await import('.');
    const great = withCat(game(), { hunger: 100, fun: 100, energy: 100, hygiene: 100, social: 100, bladder: 100 });
    expect(gameReward(great, 'mouseHunt', 20, T0)).toEqual({ coins: 25, bonus: true });
    const meh = withCat(game(), { hunger: 50, fun: 50, energy: 50, hygiene: 50, social: 50, bladder: 50 });
    expect(gameReward(meh, 'mouseHunt', 20, T0)).toEqual({ coins: 20, bonus: false });
  });
});
