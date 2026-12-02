import { describe, expect, it } from 'vitest';
import { bondTier, combineMods } from './content';
import {
  adopt,
  buy,
  canPlay,
  claimDaily,
  createInitialState,
  feed,
  finishGame,
  isInUse,
  MAX_CATCH_UP_MIN,
  STAT_KEYS,
  migrate,
  modsOf,
  moodOf,
  pet,
  tick,
  toggleSleep,
  useItem,
  wash,
  xpToNext,
  type AdoptOptions,
  type GameState,
} from '.';

const T0 = new Date(2026, 11, 1, 12, 0, 0).getTime();
const MIN = 60_000;
const DAY = 24 * 60 * MIN;
const never = (): number => 0.999;
const always = (): number => 0;

function newGame(opts: Partial<AdoptOptions> = {}): GameState {
  return adopt(
    createInitialState(T0),
    { name: 'Pixel', sex: 'boy', fur: 'ginger', eyes: 'green', traits: [], ...opts },
    T0,
    () => 0.3,
  );
}

function withCat(s: GameState, patch: Partial<NonNullable<GameState['cat']>>): GameState {
  return { ...s, cat: { ...s.cat!, ...patch } };
}

describe('adopt', () => {
  it('creates a cat with starting stats, coins and a diary entry', () => {
    const s = newGame();
    expect(s.cat?.name).toBe('Pixel');
    expect(s.cat?.level).toBe(1);
    expect(s.coins).toBe(30);
    expect(s.cat?.favoriteFood).toBe('fish');
    expect(s.diary[0]).toMatchObject({ kind: 'adopt' });
  });

  it('falls back to a default name and trims long names', () => {
    expect(newGame({ name: '   ' }).cat?.name).toBe('Kitty');
    expect(newGame({ name: 'x'.repeat(40) }).cat?.name).toHaveLength(16);
  });

  it('keeps at most two unique traits', () => {
    expect(newGame({ traits: ['lazy', 'lazy', 'cuddly', 'sassy'] }).cat?.traits).toEqual(['lazy', 'cuddly']);
  });
});

describe('personality', () => {
  it('combines trait multipliers', () => {
    const m = combineMods([{ decay: { energy: 0.5 } }, { decay: { energy: 0.5 }, xp: 2 }]);
    expect(m.decay.energy).toBe(0.25);
    expect(m.xp).toBe(2);
    expect(m.decay.hunger).toBe(1);
  });

  it('lazy cats lose energy slower than playful ones', () => {
    const lazy = tick(newGame({ traits: ['lazy'] }), T0 + 60 * MIN, never).state.cat!;
    const playful = tick(newGame({ traits: ['playful'] }), T0 + 60 * MIN, never).state.cat!;
    expect(lazy.energy).toBeGreaterThan(playful.energy);
  });

  it('furniture affects the simulation too', () => {
    let s = { ...newGame(), coins: 500 };
    s = withCat(s, { level: 5 });
    s = buy(s, 'bed', T0).state;
    expect(modsOf(s).sleepRate).toBeCloseTo(1.4);
    s = useItem(s, 'bed', T0).state;
    expect(modsOf(s).sleepRate).toBe(1);
  });
});

describe('tick', () => {
  it('decays stats over time', () => {
    const s = tick(newGame(), T0 + 10 * MIN, never).state;
    expect(s.cat!.hunger).toBeCloseTo(70);
    expect(s.cat!.energy).toBeCloseTo(82);
  });

  it('never goes below zero', () => {
    const s = tick(newGame(), T0 + 100 * 60 * MIN, never).state;
    expect(s.cat!.hunger).toBe(0);
  });

  it('caps offline catch-up', () => {
    const a = tick(newGame(), T0 + MAX_CATCH_UP_MIN * MIN, never).state;
    const b = tick(newGame(), T0 + 10 * MAX_CATCH_UP_MIN * MIN, never).state;
    for (const k of STAT_KEYS) expect(a.cat![k]).toBeCloseTo(b.cat![k]);
  });

  it('restores energy while asleep and wakes up when full', () => {
    let s = withCat(newGame(), { energy: 50, asleep: true });
    const r = tick(s, T0 + 20 * MIN, never);
    s = r.state;
    expect(s.cat!.energy).toBe(100);
    expect(s.cat!.asleep).toBe(false);
    expect(r.events).toContainEqual({ type: 'wokeUp' });
  });

  it('fades annoyance and grows boredom', () => {
    let s = newGame();
    s.cat!.feelings.annoyance = 80;
    s = tick(s, T0 + 5 * MIN, never).state;
    expect(s.cat!.feelings.annoyance).toBe(40);
    expect(s.cat!.feelings.boredom).toBe(5);
  });

  it('a bonded happy cat brings gifts', () => {
    const s = withCat(newGame(), { bond: 70, fun: 90 });
    const r = tick(s, T0 + MIN, always);
    expect(r.events.some((e) => e.type === 'gift')).toBe(true);
    expect(r.state.counters.gifts).toBe(1);
    expect(r.state.coins).toBeGreaterThan(s.coins);
  });

  it('strangers bring no gifts', () => {
    const r = tick(newGame(), T0 + MIN, always);
    expect(r.events.some((e) => e.type === 'gift')).toBe(false);
  });
});

describe('feeding', () => {
  it('free kibble raises hunger', () => {
    const s = withCat(newGame(), { hunger: 40 });
    expect(feed(s, 'kibble', T0).state.cat!.hunger).toBe(58);
  });

  it('refuses when full, asleep, broke or locked', () => {
    expect(feed(withCat(newGame(), { hunger: 99 }), 'kibble', T0).events[0]).toEqual({ type: 'denied', reason: 'full' });
    expect(feed(withCat(newGame(), { asleep: true }), 'kibble', T0).events[0]).toMatchObject({ reason: 'asleep' });
    expect(feed({ ...newGame(), coins: 0 }, 'fish', T0).events[0]).toMatchObject({ reason: 'noCoins' });
    expect(feed(newGame(), 'shrimp', T0).events[0]).toMatchObject({ reason: 'locked' });
  });

  it('discovers the favorite food once, with double joy', () => {
    const s = withCat(newGame(), { hunger: 20, fun: 20 });
    const r = feed(s, 'fish', T0);
    expect(r.events).toContainEqual({ type: 'favorite', food: 'fish', first: true });
    expect(r.state.cat!.fun).toBe(36);
    expect(r.state.achievements).toContain('gourmet');
    const again = feed(withCat(r.state, { hunger: 20 }), 'fish', T0);
    expect(again.events).toContainEqual({ type: 'favorite', food: 'fish', first: false });
  });
});

describe('petting and feelings', () => {
  it('petting makes the cat happier and builds the bond', () => {
    const s = withCat(newGame(), { fun: 50 });
    const r = pet(s, T0);
    expect(r.state.cat!.fun).toBe(54);
    expect(r.state.cat!.bond).toBeGreaterThan(s.cat!.bond);
    expect(r.events).toContainEqual({ type: 'purr' });
  });

  it('too much petting makes the cat hiss', () => {
    let s = newGame();
    const events: string[] = [];
    for (let i = 0; i < 12; i++) {
      const r = pet(s, T0);
      s = r.state;
      events.push(...r.events.map((e) => e.type));
    }
    expect(events).toContain('hiss');
    expect(events.indexOf('warn')).toBeGreaterThan(-1);
    expect(events.indexOf('warn')).toBeLessThan(events.indexOf('hiss'));
    expect(s.counters.hissed).toBeGreaterThan(0);
    expect(s.achievements).toContain('boundaries');
    expect(moodOf(s.cat!)).toBe('grumpy');
  });

  it('cuddly cats tolerate more petting than sassy ones', () => {
    const hissesAfter = (s: GameState): number => {
      for (let i = 1; i <= 20; i++) {
        const r = pet(s, T0);
        if (r.events.some((e) => e.type === 'hiss')) return i;
        s = r.state;
      }
      return Infinity;
    };
    expect(hissesAfter(newGame({ traits: ['cuddly'] }))).toBeGreaterThan(hissesAfter(newGame({ traits: ['sassy'] })));
  });

  it('baths annoy the cat, neat cats less so', () => {
    const plain = wash(newGame(), T0).state.cat!;
    const neat = wash(newGame({ traits: ['neat'] }), T0).state.cat!;
    expect(plain.feelings.annoyance).toBe(30);
    expect(neat.feelings.annoyance).toBe(15);
    expect(moodOf(wash(wash(newGame(), T0).state, T0).state.cat!)).toBe('grumpy');
  });
});

describe('moods', () => {
  it('derives a mood from stats and feelings', () => {
    const base = newGame().cat!;
    expect(moodOf({ ...base, asleep: true })).toBe('sleeping');
    expect(moodOf({ ...base, hunger: 10 })).toBe('hungry');
    expect(moodOf({ ...base, hygiene: 10 })).toBe('dirty');
    expect(moodOf({ ...base, energy: 10 })).toBe('tired');
    expect(moodOf({ ...base, fun: 10 })).toBe('sad');
    expect(moodOf({ ...base, feelings: { ...base.feelings, excitement: 90 } })).toBe('excited');
    expect(moodOf({ ...base, feelings: { ...base.feelings, excitement: 0, boredom: 80 } })).toBe('bored');
    expect(moodOf({ ...base, feelings: { ...base.feelings, excitement: 0 } })).toBe('happy');
    expect(moodOf({ ...base, bond: 70, feelings: { ...base.feelings, excitement: 0 } })).toBe('loving');
  });

  it('neat cats feel dirty sooner', () => {
    const base = newGame({ traits: ['neat'] }).cat!;
    expect(moodOf({ ...base, hygiene: 35 })).toBe('dirty');
  });
});

describe('sleep', () => {
  it('only naps when sleepy', () => {
    expect(toggleSleep(newGame(), T0).events[0]).toMatchObject({ reason: 'notSleepy' });
    expect(toggleSleep(withCat(newGame(), { energy: 50 }), T0).state.cat!.asleep).toBe(true);
  });
});

describe('games and progression', () => {
  it('blocks play when tired, asleep or grumpy', () => {
    expect(canPlay(withCat(newGame(), { energy: 5 }))).toBe('tooTired');
    expect(canPlay(withCat(newGame(), { asleep: true }))).toBe('asleep');
    const g = newGame();
    g.cat!.feelings.annoyance = 90;
    expect(canPlay(g)).toBe('grumpy');
    expect(canPlay(newGame())).toBeNull();
  });

  it('pays coins, spends energy, cures boredom', () => {
    const s = newGame();
    s.cat!.feelings.boredom = 90;
    const r = finishGame(s, 'mouseHunt', { score: 10, caught: 8 }, T0).state;
    expect(r.coins).toBe(40);
    expect(r.cat!.energy).toBe(73);
    expect(r.cat!.feelings.boredom).toBe(0);
    expect(r.counters.miceCaught).toBe(8);
    expect(r.best.mouseHunt).toBe(10);
  });

  it('reports a new best only when beating a previous score', () => {
    let s = finishGame(newGame(), 'fishRain', { score: 5, caught: 5 }, T0).state;
    const r = finishGame(s, 'fishRain', { score: 9, caught: 9 }, T0);
    expect(r.events).toContainEqual({ type: 'newBest', game: 'fishRain', score: 9 });
    s = r.state;
    expect(finishGame(s, 'fishRain', { score: 3, caught: 3 }, T0).events.some((e) => e.type === 'newBest')).toBe(false);
  });

  it('counts memory wins and the all-games award', () => {
    let s = newGame();
    s = finishGame(s, 'mouseHunt', { score: 1, caught: 1 }, T0).state;
    s = finishGame(s, 'fishRain', { score: 1, caught: 1 }, T0).state;
    s = withCat(s, { energy: 100 });
    s = finishGame(s, 'memory', { score: 10, caught: 8, won: true }, T0).state;
    expect(s.counters.memoryWins).toBe(1);
    expect(s.achievements).toEqual(expect.arrayContaining(['memory', 'allGames']));
  });

  it('levels up several times at once and pays out', () => {
    const s = withCat(newGame(), { xp: 0 });
    const r = finishGame(s, 'mouseHunt', { score: 200, caught: 0 }, T0);
    const ups = r.events.filter((e) => e.type === 'levelUp');
    expect(ups.length).toBeGreaterThan(1);
    expect(r.state.cat!.xp).toBeLessThan(xpToNext(r.state.cat!.level));
  });

  it('curious cats learn faster', () => {
    const plain = finishGame(newGame(), 'mouseHunt', { score: 0, caught: 0 }, T0).state.cat!;
    const curious = finishGame(newGame({ traits: ['curious'] }), 'mouseHunt', { score: 0, caught: 0 }, T0).state.cat!;
    expect(curious.xp).toBeGreaterThan(plain.xp);
  });
});

describe('items', () => {
  it('buys, wears and takes off clothes per slot', () => {
    let s = { ...newGame(), coins: 200 };
    s = buy(s, 'bow', T0).state;
    s = buy(s, 'round', T0).state;
    expect(s.cat!.outfit).toEqual({ head: 'bow', face: 'round', neck: null });
    s = useItem(s, 'bow', T0).state;
    expect(s.cat!.outfit.head).toBeNull();
    expect(isInUse(s, 'round')).toBe(true);
  });

  it('respects level locks, ownership and price', () => {
    const s = { ...newGame(), coins: 1000 };
    expect(buy(s, 'crown', T0).events[0]).toMatchObject({ reason: 'locked' });
    expect(buy({ ...s, coins: 1 }, 'bow', T0).events[0]).toMatchObject({ reason: 'noCoins' });
    expect(useItem(s, 'bow', T0).events[0]).toMatchObject({ reason: 'notOwned' });
    expect(buy(s, 'cozy', T0).events[0]).toMatchObject({ reason: 'alreadyOwned' });
  });

  it('switches wallpaper', () => {
    let s = withCat({ ...newGame(), coins: 500 }, { level: 3 });
    s = buy(s, 'mint', T0).state;
    expect(s.room.wallpaper).toBe('mint');
    s = useItem(s, 'cozy', T0).state;
    expect(s.room.wallpaper).toBe('cozy');
  });
});

describe('bond', () => {
  it('maps bond to tiers', () => {
    expect(bondTier(0)).toBe('stranger');
    expect(bondTier(30)).toBe('friend');
    expect(bondTier(60)).toBe('buddy');
    expect(bondTier(90)).toBe('soulmate');
  });

  it('announces a new tier', () => {
    const s = withCat(newGame(), { bond: 24.9 });
    expect(pet(s, T0).events).toContainEqual({ type: 'bond', tier: 'friend' });
  });
});

describe('daily treat', () => {
  it('grows the streak on consecutive days and resets after a gap', () => {
    let r = claimDaily(newGame(), T0);
    expect(r.events).toContainEqual({ type: 'daily', streak: 1, coins: 15 });
    expect(claimDaily(r.state, T0 + MIN).events[0]).toMatchObject({ type: 'denied' });
    r = claimDaily(r.state, T0 + DAY);
    expect(r.state.daily.streak).toBe(2);
    r = claimDaily(r.state, T0 + 4 * DAY);
    expect(r.state.daily.streak).toBe(1);
  });
});

describe('migrate', () => {
  it('upgrades a v1 save', () => {
    const v1 = {
      version: 1,
      coins: 77,
      owned: ['bow', 'glasses', 'nonsense'],
      achievements: ['firstMeal'],
      counters: { fed: 3, petted: 2, washed: 1, miceCaught: 0, fishCaught: 0, gamesPlayed: 0 },
      lastTick: T0,
      cat: { name: 'Old', fur: 'gray', eyes: 'blue', hunger: 50, fun: 60, energy: 70, hygiene: 80, xp: 5, level: 2, adoptedAt: T0, asleep: false, accessory: 'glasses' },
    };
    const s = migrate(v1)!;
    expect(s.version).toBe(5);
    expect(s.owned).toEqual(['bow', 'glasses']);
    expect(s.cat!.outfit.face).toBe('glasses');
    expect(s.cat!.level).toBe(2);
    expect(s.counters.fed).toBe(3);
    expect(s.counters.hissed).toBe(0);
  });

  it('rejects garbage', () => {
    expect(migrate(null)).toBeNull();
    expect(migrate({ version: 9 })).toBeNull();
  });
});
