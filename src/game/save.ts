import {
  ACHIEVEMENTS,
  FOODS,
  ITEMS,
  MOODLETS,
  SKILL_IDS,
  type AchievementId,
  type FoodId,
  type ItemId,
  type SkillId,
  type Slot,
  type TraitId,
} from './content';
import {
  createInitialState,
  newCat,
} from './rules';
import {
  EYE_COLORS,
  FURS,
  type ActiveMoodlet,
  type DiaryEntry,
  type EyeColor,
  type Feelings,
  type Fur,
  type GameState,
  type Wish,
} from './types';

export function migrate(raw: unknown): GameState | null {
  if (!raw || typeof raw !== 'object') return null;
  const v = raw as Record<string, unknown>;
  if (typeof v.lastTick !== 'number' || typeof v.coins !== 'number' || ![1, 2, 3, 4, 5].includes(v.version as number)) return null;
  const base = createInitialState(v.lastTick);
  base.coins = v.coins;
  base.owned = (Array.isArray(v.owned) ? v.owned : []).filter((id): id is ItemId => typeof id === 'string' && id in ITEMS);
  base.achievements = (Array.isArray(v.achievements) ? v.achievements : []).filter(
    (id): id is AchievementId => typeof id === 'string' && id in ACHIEVEMENTS,
  );
  const obj = (x: unknown): Record<string, unknown> => (x && typeof x === 'object' ? (x as Record<string, unknown>) : {});
  Object.assign(base.counters, obj(v.counters));
  Object.assign(base.plays, obj(v.plays));
  Object.assign(base.best, obj(v.best));
  Object.assign(base.daily, obj(v.daily));
  Object.assign(base.room, obj(v.room));
  if (Array.isArray(v.diary)) base.diary = v.diary as DiaryEntry[];
  if ((v.version as number) >= 5) {
    base.points = typeof v.points === 'number' ? v.points : 0;
    base.aspiration = (v.aspiration as GameState['aspiration']) ?? null;
    base.aspirationTiers = obj(v.aspirationTiers) as GameState['aspirationTiers'];
    base.rewardTraits = Array.isArray(v.rewardTraits) ? (v.rewardTraits as GameState['rewardTraits']) : [];
    base.adventure = (v.adventure as GameState['adventure']) ?? null;
    base.friends = obj(v.friends) as GameState['friends'];
    base.visitor = (v.visitor as GameState['visitor']) ?? null;
    base.dailyGoals = Array.isArray(v.dailyGoals) ? (v.dailyGoals as GameState['dailyGoals']) : [];
  }
  if ((v.version as number) >= 4) {
    base.collection = obj(v.collection) as GameState['collection'];
    base.album = obj(v.album) as GameState['album'];
    base.tricks = obj(v.tricks) as GameState['tricks'];
  }
  if ((v.version as number) >= 3) {
    if (Array.isArray(v.wishes)) base.wishes = v.wishes as Wish[];
    if (typeof v.nextWishAt === 'number') base.nextWishAt = v.nextWishAt;
    if (typeof v.wishSeq === 'number') base.wishSeq = v.wishSeq;
  }
  const old = v.cat as Record<string, unknown> | null;
  if (old && typeof old === 'object') {
    const num = (x: unknown, d: number): number => (typeof x === 'number' && Number.isFinite(x) ? x : d);
    const cat = newCat(
      {
        name: String(old.name ?? 'Kitty'),
        sex: old.sex === 'boy' ? 'boy' : 'girl',
        fur: FURS.includes(old.fur as Fur) ? (old.fur as Fur) : 'ginger',
        eyes: EYE_COLORS.includes(old.eyes as EyeColor) ? (old.eyes as EyeColor) : 'green',
        traits: Array.isArray(old.traits) ? (old.traits as TraitId[]) : [],
      },
      num(old.adoptedAt, v.lastTick),
    );
    cat.favoriteFood = typeof old.favoriteFood === 'string' && old.favoriteFood in FOODS ? (old.favoriteFood as FoodId) : 'fish';
    cat.favoriteKnown = Boolean(old.favoriteKnown);
    cat.hunger = num(old.hunger, 70);
    cat.fun = num(old.fun ?? old.happiness, 70);
    cat.energy = num(old.energy, 70);
    cat.hygiene = num(old.hygiene ?? old.cleanliness, 70);
    cat.social = num(old.social, 70);
    cat.bladder = num(old.bladder, 80);
    cat.bond = num(old.bond, 20);
    cat.xp = num(old.xp, 0);
    cat.level = num(old.level, 1);
    cat.asleep = Boolean(old.asleep);
    cat.feelings = { ...cat.feelings, ...obj(old.feelings) } as Feelings;
    if (Array.isArray(old.moodlets)) cat.moodlets = (old.moodlets as ActiveMoodlet[]).filter((m) => m.id in MOODLETS);
    cat.skills = { ...cat.skills, ...obj(old.skills) } as Record<SkillId, number>;
    for (const k of SKILL_IDS) cat.skills[k] = num(cat.skills[k], 0);
    const outfit = obj(old.outfit);
    for (const slot of ['head', 'face', 'neck'] as Slot[]) {
      const id = outfit[slot];
      if (typeof id === 'string' && id in ITEMS) cat.outfit[slot] = id as ItemId;
    }
    const accessory = old.accessory;
    if (typeof accessory === 'string' && accessory in ITEMS) cat.outfit[ITEMS[accessory as ItemId].kind as Slot] = accessory as ItemId;
    base.cat = cat;
  }
  return base;
}
