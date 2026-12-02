import { describe, expect, it } from 'vitest';
import {
  adopt,
  buyReward,
  chooseAspiration,
  claimDaily,
  createInitialState,
  currentTier,
  dailyProgress,
  feed,
  goalProgress,
  giveGift,
  inviteFriend,
  receiveVisits,
  modsOf,
  pet,
  socialize,
  startAdventure,
  tick,
  usePotion,
  type AdoptOptions,
  type GameState,
} from '.';
import { compatibility, friendTier } from './content';

const T0 = new Date(2026, 11, 1, 12, 0, 0).getTime();
const MIN = 60_000;
const never = (): number => 0.999;
const always = (): number => 0;

function game(opts: Partial<AdoptOptions> = {}): GameState {
  return adopt(createInitialState(T0), { name: 'Pixel', sex: 'boy', fur: 'ginger', eyes: 'green', traits: [], ...opts }, T0, () => 0.3);
}
const withCat = (s: GameState, patch: Partial<NonNullable<GameState['cat']>>): GameState => ({ ...s, cat: { ...s.cat!, ...patch } });

describe('aspirations', () => {
  it('choosing an aspiration shows the first tier goals', () => {
    const s = chooseAspiration(game(), 'pampered', T0).state;
    const tier = currentTier(s)!;
    expect(tier.tier).toBe(0);
    expect(goalProgress(s, tier.goals[0])).toEqual([0, 3]);
  });

  it('completing a tier pays points and advances', () => {
    let s = chooseAspiration({ ...game(), coins: 999 }, 'pampered', T0).state;
    s.counters.wishes = 3;
    s.counters.fed = 9;
    s = withCat(s, { hunger: 20 });
    const r = feed(s, 'kibble', T0);
    expect(r.events).toContainEqual({ type: 'aspirationTier', id: 'pampered', tier: 1, points: 150 });
    expect(r.state.points).toBeGreaterThanOrEqual(150);
    expect(r.state.aspirationTiers.pampered).toBe(1);
  });

  it('finishing all tiers grants the reward trait', () => {
    const s = chooseAspiration(game(), 'hunter', T0).state;
    s.aspirationTiers.hunter = 3;
    s.cat!.skills.hunting = 10_000;
    s.best.mouseHunt = 40;
    const r = pet(s, T0);
    expect(r.events).toContainEqual({ type: 'aspirationDone', id: 'hunter', trait: 'predator' });
    expect(r.state.rewardTraits).toContain('predator');
    expect(modsOf(r.state).gameJoy).toBeGreaterThan(1);
  });
});

describe('rewards', () => {
  it('reward traits cost points and change the simulation', () => {
    expect(buyReward(game(), 'steelBladder', T0).events[0]).toMatchObject({ reason: 'noPoints' });
    const r = buyReward({ ...game(), points: 1000 }, 'steelBladder', T0);
    expect(r.state.points).toBe(100);
    expect(modsOf(r.state).decay.bladder).toBeCloseTo(0.6);
    expect(buyReward({ ...game(), points: 9999 }, 'predator', T0).events[0]).toMatchObject({ reason: 'locked' });
  });

  it('a refresh potion tops up every need', () => {
    const s = withCat({ ...game(), points: 500 }, { hunger: 10, energy: 10, social: 10 });
    const cat = usePotion(s, 'refresh', T0).state.cat!;
    expect(cat.hunger).toBe(50);
    expect(cat.energy).toBe(50);
  });
});

describe('adventures', () => {
  it('the cat leaves, is unavailable, then returns with loot', () => {
    let s = startAdventure(game(), 'garden', T0).state;
    expect(s.adventure?.id).toBe('garden');
    expect(pet(s, T0).events[0]).toMatchObject({ reason: 'away' });
    const r = tick(s, T0 + 11 * MIN, always);
    const back = r.events.find((e) => e.type === 'adventureBack');
    expect(back).toMatchObject({ type: 'adventureBack', id: 'garden', outcome: 'great' });
    s = r.state;
    expect(s.adventure).toBeNull();
    expect(s.counters.adventures).toBe(1);
    expect(s.coins).toBeGreaterThan(30);
  });

  it('bad outcomes leave the cat scared and dirty', () => {
    const s = startAdventure(game(), 'garden', T0).state;
    const r = tick(s, T0 + 11 * MIN, never);
    expect(r.events.find((e) => e.type === 'adventureBack')).toMatchObject({ outcome: 'bad' });
    expect(r.state.cat!.moodlets.map((m) => m.id)).toContain('scared');
  });

  it('requires level and energy', () => {
    expect(startAdventure(game(), 'forest', T0).events[0]).toMatchObject({ reason: 'locked' });
    expect(startAdventure(withCat(game(), { energy: 5 }), 'garden', T0).events[0]).toMatchObject({ reason: 'tooTired' });
  });
});

describe('neighbors', () => {
  it('a neighbor can drop by and leaves later', () => {
    const r = tick(game(), T0 + MIN, () => 0.001);
    const visit = r.events.find((e) => e.type === 'visitor');
    expect(visit).toBeDefined();
    expect(r.state.visitor).not.toBeNull();
    const later = tick(r.state, T0 + 10 * MIN, never);
    expect(later.events.some((e) => e.type === 'visitorLeft')).toBe(true);
  });

  it('socializing builds friendship based on compatibility', () => {
    expect(compatibility(['playful'], 'playful')).toBeGreaterThan(compatibility(['sassy'], 'cuddly'));
    let s = game({ traits: ['playful'] });
    s = { ...s, visitor: { id: 'pixie', until: T0 + 6 * MIN }, friends: { pixie: 0 } };
    const r = socialize(s, 'play', T0, always);
    expect(r.events.find((e) => e.type === 'social')).toMatchObject({ accepted: true });
    expect(r.state.friends.pixie).toBeGreaterThan(9);
    expect(r.state.cat!.social).toBeGreaterThan(s.cat!.social);
  });

  it('can be rejected, and hissing hurts the friendship', () => {
    const s = { ...game(), visitor: { id: 'sir' as const, until: T0 + 6 * MIN }, friends: { sir: 0 } };
    expect(socialize(s, 'play', T0, never).state.friends.sir).toBe(-3);
    expect(socialize(s, 'hiss', T0, never).state.friends.sir).toBe(-15);
  });

  it('friends can be invited over', () => {
    expect(inviteFriend(game(), 'luna', T0).events[0]).toMatchObject({ reason: 'notFriend' });
    const r = inviteFriend({ ...game(), friends: { luna: 40 } }, 'luna', T0);
    expect(r.state.visitor?.id).toBe('luna');
    expect(friendTier(40)).toBe('friend');
  });
});

describe('daily goals', () => {
  it('a new day brings three goals that pay when done', () => {
    let s = claimDaily(game(), T0, () => 0).state;
    expect(s.dailyGoals).toHaveLength(3);
    const goal = s.dailyGoals[0];
    expect(goal.key).toBe('fed');
    s = withCat({ ...s, coins: 999 }, { hunger: 10 });
    s.counters.fed += 2;
    const r = feed(s, 'kibble', T0);
    expect(dailyProgress(r.state, 0)).toBe(3);
    expect(r.events).toContainEqual({ type: 'dailyGoal', index: 0 });
  });
});

describe('online visits', () => {
  it('guests cheer the cat up and gifts pay coins', () => {
    const s = withCat(game(), { social: 20 });
    const r = receiveVisits(s, [
      { guestName: 'Alex', action: 'gift', message: null },
      { guestName: 'Alex', action: 'note', message: 'hi!' },
      { guestName: 'Sam', action: 'pet', message: null },
    ], T0);
    expect(r.events).toContainEqual({ type: 'guests', count: 3, gifts: 1, names: ['Alex', 'Sam'] });
    expect(r.state.coins).toBe(s.coins + 10);
    expect(r.state.cat!.social).toBe(38);
    expect(r.state.diary.filter((d) => d.kind === 'guest')).toHaveLength(3);
  });

  it('giving a gift costs coins', () => {
    expect(giveGift({ ...game(), coins: 5 }, T0).events[0]).toMatchObject({ reason: 'noCoins' });
    expect(giveGift(game(), T0).state.coins).toBe(20);
  });
});
