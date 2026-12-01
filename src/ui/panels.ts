import {
  BOND_TIERS,
  FOODS,
  INTERACTIONS,
  ITEMS,
  MOODLETS,
  SKILL_ICONS,
  SKILL_IDS,
  bondTier,
  skillLevel,
  skillXpFor,
  type FoodId,
  type InteractionId,
  type ItemKind,
} from '../game/content';
import {
  STAT_KEYS,
  moodLevel,
  moodScore,
  moodletsOf,
  type GameId,
  type GameState,
  type MoodLevel,
  type StatKey,
  type Wish,
} from '../game/state';
import { t, tk } from '../i18n';
import { h } from './dom';
import { coinSvg, icon, type IconName } from './icons';

export const NEED_ICON: Record<StatKey, IconName> = {
  hunger: 'bowl',
  fun: 'star',
  energy: 'bolt',
  hygiene: 'drop',
  social: 'heart',
  bladder: 'litter',
};

export const MOOD_COLOR: Record<MoodLevel, string> = {
  miserable: '#E5484D',
  unhappy: '#F76B15',
  fine: '#F5B800',
  happy: '#84CC16',
  joyful: '#22C55E',
  ecstatic: '#14B8A6',
};

export const GAME_EMOJI: Record<GameId, string> = { mouseHunt: '🐭', fishRain: '🐟', memory: '🧠' };
const KIND_EMOJI: Record<ItemKind, string> = { head: '🎩', face: '👓', neck: '🎀', furniture: '🛋️', wallpaper: '🖼️' };

export function wishText(w: Wish): string {
  switch (w.kind) {
    case 'eat':
      return t('wish.eat', { target: tk(`food.${w.target}`).toLowerCase() });
    case 'play':
      return t('wish.play', { target: tk(`game.${w.target}`) });
    case 'score':
      return t('wish.score', { target: tk(`game.${w.target}`), n: w.n ?? 0 });
    case 'interact':
      return t('wish.interact', { target: tk(`int.${w.target}`).toLowerCase() });
    case 'buy':
      return t('wish.buy', { target: tk(`wishTarget.${w.target}`) });
    case 'nap':
      return t('wish.nap');
    case 'clean':
      return t('wish.clean');
  }
}

export function wishEmoji(w: Wish): string {
  switch (w.kind) {
    case 'eat':
      return FOODS[w.target as FoodId]?.emoji ?? '🍽️';
    case 'play':
    case 'score':
      return GAME_EMOJI[w.target as GameId] ?? '🎮';
    case 'interact':
      return INTERACTIONS[w.target as InteractionId]?.emoji ?? '💬';
    case 'buy':
      return KIND_EMOJI[w.target as ItemKind] ?? '🛍️';
    case 'nap':
      return '😴';
    case 'clean':
      return '🧽';
  }
}

/** Sims-style bars: color slides from red to green with the value. */
export function needBars(state: GameState): HTMLElement {
  const cat = state.cat!;
  return h(
    'div',
    { class: 'need-bars' },
    ...STAT_KEYS.map((k) => {
      const v = Math.round(cat[k]);
      return h(
        'div',
        { class: `need ${v < 25 ? 'low' : ''}`, style: { '--v': String(v) }, role: 'meter', 'aria-label': t(`stat.${k}`), 'aria-valuenow': String(v), 'aria-valuemin': '0', 'aria-valuemax': '100' },
        h('span', { class: 'need-ico', html: icon(NEED_ICON[k]) }),
        h('span', { class: 'need-name' }, t(`stat.${k}`)),
        h('span', { class: 'need-track' }, h('span', { class: 'need-fill' })),
      );
    }),
  );
}

/** Compact rings for the mobile status strip. */
export function needRings(state: GameState): HTMLElement {
  const cat = state.cat!;
  return h(
    'div',
    { class: 'need-rings' },
    ...STAT_KEYS.map((k) => {
      const v = Math.round(cat[k]);
      return h(
        'div',
        { class: `ring ${v < 25 ? 'low' : ''}`, style: { '--v': String(v) }, title: `${t(`stat.${k}`)} ${v}%` },
        h('span', { class: 'ring-ico', html: icon(NEED_ICON[k]) }),
      );
    }),
  );
}

export function moodMeter(state: GameState, now: number): HTMLElement {
  const score = moodScore(state, now);
  const level = moodLevel(score);
  return h(
    'div',
    { class: 'mood-meter', style: { '--mood': MOOD_COLOR[level], '--score': String((score + 100) / 2) } },
    h('span', { class: 'gem', html: gemSvg() }),
    h('span', { class: 'mood-text' }, h('small', null, state.cat!.name), h('strong', null, t(`level.${level}`))),
  );
}

export const gemSvg = (): string =>
  `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 L20 9 L12 22 L4 9 Z" fill="var(--mood)"/><path d="M12 2 L16 9 L12 22 L8 9 Z" fill="#fff" opacity=".28"/><path d="M4 9 H20" stroke="#fff" stroke-opacity=".5" stroke-width="1"/><path d="M12 2 L20 9 L12 22 L4 9 Z" fill="none" stroke="rgba(0,0,0,.18)" stroke-width="1" stroke-linejoin="round"/></svg>`;

export function moodletChips(state: GameState, now: number, limit = 99): HTMLElement {
  const list = moodletsOf(state, now).slice(0, limit);
  if (!list.length) return h('p', { class: 'muted small' }, '—');
  return h(
    'div',
    { class: 'moodlets' },
    ...list.map((m) => {
      const left = m.until ? Math.max(1, Math.ceil((m.until - now) / 60000)) : null;
      return h(
        'div',
        { class: `moodlet ${m.value >= 0 ? 'pos' : 'neg'}`, title: t(`moodlet.${m.id}`) },
        h('span', { class: 'moodlet-emoji' }, MOODLETS[m.id].emoji),
        h('span', { class: 'moodlet-name' }, t(`moodlet.${m.id}`)),
        h('span', { class: 'moodlet-val' }, `${m.value > 0 ? '+' : ''}${m.value}`),
        left ? h('span', { class: 'moodlet-time' }, `${left}m`) : null,
      );
    }),
  );
}

export function wishCards(state: GameState, now: number, compact = false): HTMLElement {
  if (!state.wishes.length) return h('p', { class: 'muted small' }, t('wishes.empty'));
  return h(
    'div',
    { class: `wishes ${compact ? 'compact' : ''}` },
    ...state.wishes.map((w) => {
      const left = Math.max(0, w.until - now);
      return h(
        'div',
        { class: 'wish', title: wishText(w), style: { '--left': String(Math.min(1, left / (90 * 60000))) } },
        h('span', { class: 'wish-emoji' }, wishEmoji(w)),
        h('span', { class: 'wish-text' }, wishText(w)),
        h('span', { class: 'wish-reward', html: `${coinSvg()}${w.reward}` }),
      );
    }),
  );
}

export function skillList(state: GameState): HTMLElement {
  const cat = state.cat!;
  return h(
    'div',
    { class: 'skills' },
    ...SKILL_IDS.map((id) => {
      const xp = cat.skills[id];
      const lvl = skillLevel(xp);
      const from = skillXpFor(lvl);
      const to = skillXpFor(lvl + 1);
      const pct = lvl >= 10 ? 100 : ((xp - from) / (to - from)) * 100;
      return h(
        'div',
        { class: 'skill' },
        h('span', { class: 'skill-ico' }, SKILL_ICONS[id]),
        h('span', { class: 'skill-name' }, t(`skill.${id}`)),
        h('span', { class: 'pips' }, ...Array.from({ length: 10 }, (_, i) => h('i', { class: i < lvl ? 'on' : i === lvl ? 'next' : '', style: i === lvl ? { '--p': `${pct}%` } : undefined }))),
      );
    }),
  );
}

export function bondBar(state: GameState): HTMLElement {
  const bond = state.cat!.bond;
  const tier = bondTier(bond);
  const next = BOND_TIERS.find(([, min]) => min > bond);
  return h(
    'div',
    { class: 'bond', style: { '--v': String(Math.round(bond)) } },
    h('span', { class: 'bond-ico', html: icon('heart') }),
    h('span', { class: 'bond-text' }, h('strong', null, t(`bond.${tier}`)), next ? h('small', null, `→ ${t(`bond.${next[0]}`)}`) : null),
    h('span', { class: 'bond-track' }, h('span')),
  );
}

export const priceTag = (n: number): HTMLElement =>
  h('span', { class: 'price', html: n === 0 ? t('free') : `${coinSvg()}<b>${n}</b>` });

export const itemKindOf = (id: keyof typeof ITEMS): ItemKind => ITEMS[id].kind;
