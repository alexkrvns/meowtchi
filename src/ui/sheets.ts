import { sfx } from '../audio';
import {
  ACHIEVEMENTS,
  ACHIEVEMENT_IDS,
  FOODS,
  FOOD_IDS,
  GAME_SKILL,
  ITEMS,
  TRAITS,
  itemsOfKind,
  stageOf,
  type ItemId,
  type ItemKind,
} from '../game/content';
import {
  GAME_IDS,
  buy,
  canPlay,
  cleanLitter,
  feed,
  isInUse,
  isOwned,
  toggleSleep,
  useItem,
  wash,
  type DiaryEntry,
  type GameState,
} from '../game/state';
import { t, tk } from '../i18n';
import { canShareFiles, downloadCard, shareCard } from './card';
import { catSvg } from './catSvg';
import type { AppCtx, SheetKind } from './context';
import { h } from './dom';
import { burst } from './effects';
import { icon, type IconName } from './icons';
import { GAME_EMOJI, bondBar, moodMeter, moodletChips, needBars, priceTag, skillList, wishCards } from './panels';
import { FURNITURE_SVG } from './room';

export interface SheetView {
  title: string;
  body: HTMLElement;
}

const SHOP_TABS: ItemKind[] = ['head', 'face', 'neck', 'wallpaper', 'furniture'];
let shopTab: ItemKind = 'head';

export function buildSheet(kind: SheetKind, ctx: AppCtx): SheetView {
  const name = ctx.state.cat?.name ?? '';
  switch (kind) {
    case 'food':
      return { title: t('food.title'), body: foodSheet(ctx) };
    case 'play':
      return { title: t('play.title'), body: playSheet(ctx) };
    case 'care':
      return { title: t('care.title'), body: careSheet(ctx) };
    case 'shop':
      return { title: t('shop.title'), body: shopSheet(ctx) };
    case 'more':
      return { title: t('more.title'), body: moreSheet(ctx) };
    case 'awards':
      return { title: t('awards.title'), body: awardsSheet(ctx.state) };
    case 'diary':
      return { title: t('diary.title', { name }), body: diarySheet(ctx.state) };
    case 'profile':
      return { title: name, body: profileSheet(ctx) };
    case 'status':
      return { title: t('status.title', { name }), body: statusSheet(ctx) };
  }
}

const section = (title: string, ...children: (Node | null)[]): HTMLElement =>
  h('section', { class: 'sheet-section' }, h('h4', null, title), ...children);

function foodSheet(ctx: AppCtx): HTMLElement {
  const { cat, coins } = ctx.state;
  const grid = h('div', { class: 'grid food-grid' });
  for (const id of FOOD_IDS) {
    const food = FOODS[id];
    const locked = (cat?.level ?? 1) < food.level;
    const fav = cat?.favoriteKnown && cat.favoriteFood === id;
    grid.append(
      h(
        'button',
        {
          class: `card tile ${locked ? 'locked' : ''} ${fav ? 'fav' : ''}`,
          disabled: locked || coins < food.price,
          onclick: (e: MouseEvent) => {
            const ok = ctx.dispatch(feed(ctx.state, id, ctx.now()), { x: e.clientX, y: e.clientY });
            if (ok) {
              ctx.closeSheet();
              ctx.goTo('bowl', 3500);
              setTimeout(() => {
                const c = ctx.catCenter();
                burst(c.x, c.y - 40, [food.emoji], 1);
                ctx.react('eat', 1600);
              }, 700);
              sfx.pop();
            }
          },
        },
        h('span', { class: 'tile-emoji' }, food.emoji),
        h('span', { class: 'tile-name' }, t(`food.${id}` as never)),
        h('span', { class: 'tile-meta' }, `+${food.hunger} ${t('stat.hunger').toLowerCase()}`),
        locked ? h('span', { class: 'badge', html: `${icon('lock')}${t('lvl', { level: food.level })}` }) : priceTag(food.price),
        fav ? h('span', { class: 'ribbon' }, `💖 ${t('food.favorite')}`) : null,
      ),
    );
  }
  return h('div', null, grid, cat?.favoriteKnown ? null : h('p', { class: 'hint' }, t('food.hint')));
}

function playSheet(ctx: AppCtx): HTMLElement {
  return h(
    'div',
    { class: 'game-list' },
    ...GAME_IDS.map((id) =>
      h(
        'button',
        {
          class: `game-card game-${id}`,
          onclick: () => {
            const denied = canPlay(ctx.state);
            if (denied) {
              sfx.nope();
              ctx.toast(t(`denied.${denied}`, { name: ctx.state.cat?.name ?? '' }));
              return;
            }
            ctx.closeSheet();
            ctx.startGame(id);
          },
        },
        h('span', { class: 'game-emoji' }, GAME_EMOJI[id]),
        h(
          'span',
          { class: 'game-text' },
          h('strong', null, t(`game.${id}` as never)),
          h('span', null, t(`game.${id}.desc` as never)),
          h(
            'span',
            { class: 'game-meta' },
            h('span', { class: 'pill' }, t('game.trains', { skill: t(`skill.${GAME_SKILL[id]}`) })),
            ctx.state.best[id] > 0 ? h('span', { class: 'pill gold' }, `🏆 ${t('game.best', { score: ctx.state.best[id] })}`) : null,
          ),
        ),
        h('span', { class: 'go', html: icon('chevron') }),
      ),
    ),
  );
}

function careSheet(ctx: AppCtx): HTMLElement {
  const s = ctx.state;
  const cat = s.cat!;
  const row = (ico: IconName, title: string, sub: string, onclick: (e: MouseEvent) => void, tone: string, disabled = false): HTMLElement =>
    h(
      'button',
      { class: `care-row tone-${tone}`, onclick, disabled },
      h('span', { class: 'care-ico', html: icon(ico) }),
      h('span', { class: 'care-text' }, h('strong', null, title), h('small', null, sub)),
      h('span', { class: 'go', html: icon('chevron') }),
    );
  const litterSub = s.room.puddle ? t('care.puddle') : s.room.litter ? t('care.litter', { n: s.room.litter }) : t('care.litterClean');
  return h(
    'div',
    { class: 'care-list' },
    row('drop', t('action.wash'), t('care.wash'), () => {
      if (ctx.dispatch(wash(ctx.state, ctx.now()))) {
        sfx.splash();
        const c = ctx.catCenter();
        burst(c.x, c.y, ['🫧', '🫧', '💧'], 9);
        ctx.toast(t('toast.wash'), '🫧');
        ctx.closeSheet();
      }
    }, 'sky'),
    row('litter', t('action.litter'), litterSub, () => {
      if (ctx.dispatch(cleanLitter(ctx.state, ctx.now()))) {
        sfx.pop();
        ctx.toast(t('toast.litterDone'), '✨');
        ctx.closeSheet();
      }
    }, 'mint', s.room.litter === 0 && !s.room.puddle),
    row(cat.asleep ? 'sun' : 'moon', cat.asleep ? t('action.wake') : t('action.sleep'), cat.asleep ? t('care.wake') : t('care.sleep'), () => {
      if (ctx.dispatch(toggleSleep(ctx.state, ctx.now()))) {
        sfx.pop();
        ctx.closeSheet();
      }
    }, 'violet'),
  );
}

function itemPreview(state: GameState, id: ItemId): string {
  const item = ITEMS[id];
  const cat = state.cat;
  if (item.kind === 'wallpaper') return `<span class="wall-swatch" data-wallpaper="${id}"></span>`;
  if (item.kind === 'furniture') return FURNITURE_SVG[id] ?? item.emoji;
  if (!cat) return item.emoji;
  return catSvg({ ...cat, outfit: { head: null, face: null, neck: null, [item.kind]: id } }, 'happy', { className: 'mini' });
}

function shopSheet(ctx: AppCtx): HTMLElement {
  const state = ctx.state;
  const level = state.cat?.level ?? 1;
  const tabs = h(
    'div',
    { class: 'tabs', role: 'tablist' },
    ...SHOP_TABS.map((kind) =>
      h(
        'button',
        {
          class: `tab ${kind === shopTab ? 'active' : ''}`,
          role: 'tab',
          'aria-selected': String(kind === shopTab),
          onclick: () => {
            shopTab = kind;
            ctx.openSheet('shop');
          },
        },
        t(`tab.${kind}`),
      ),
    ),
  );
  const grid = h('div', { class: 'grid shop-grid' });
  for (const id of itemsOfKind(shopTab)) {
    const item = ITEMS[id];
    const owned = isOwned(state, id);
    const inUse = isInUse(state, id);
    const locked = !owned && level < item.level;
    let label: string;
    if (!owned) label = t('shop.buy');
    else if (item.kind === 'wallpaper') label = inUse ? t('shop.inUse') : t('shop.use');
    else if (item.kind === 'furniture') label = inUse ? t('shop.remove') : t('shop.place');
    else label = inUse ? t('shop.takeOff') : t('shop.wear');
    grid.append(
      h(
        'div',
        { class: `card shop-item ${inUse ? 'in-use' : ''} ${locked ? 'locked' : ''}` },
        h('div', { class: `preview kind-${item.kind}`, html: itemPreview(state, id) }),
        inUse ? h('span', { class: 'in-use-badge', html: icon('check') }) : null,
        h('span', { class: 'tile-name' }, tk(`item.${id}`)),
        item.kind === 'furniture' ? h('span', { class: 'effect' }, tk(`effect.${id}`)) : null,
        h(
          'div',
          { class: 'shop-foot' },
          locked
            ? h('span', { class: 'badge', html: `${icon('lock')}${t('lvl', { level: item.level })}` })
            : owned
              ? h('span', { class: 'badge owned', html: icon('check') })
              : priceTag(item.price),
          h(
            'button',
            {
              class: `btn small ${owned ? 'soft' : 'primary'}`,
              disabled: locked || (!owned && state.coins < item.price) || (inUse && item.kind === 'wallpaper'),
              onclick: (e: MouseEvent) => {
                const result = owned ? useItem(ctx.state, id, ctx.now()) : buy(ctx.state, id, ctx.now());
                if (ctx.dispatch(result, { x: e.clientX, y: e.clientY })) {
                  if (!owned) {
                    sfx.coin();
                    burst(e.clientX, e.clientY, ['✨', item.emoji], 4);
                    ctx.toast(t('toast.bought'), item.emoji);
                  } else sfx.pop();
                }
              },
            },
            label,
          ),
        ),
      ),
    );
  }
  return h('div', null, tabs, grid);
}

function moreSheet(ctx: AppCtx): HTMLElement {
  const done = ctx.state.achievements.length;
  const item = (ico: IconName, label: string, sub: string, kind: SheetKind, tone: string): HTMLElement =>
    h(
      'button',
      { class: `care-row tone-${tone}`, onclick: () => ctx.openSheet(kind) },
      h('span', { class: 'care-ico', html: icon(ico) }),
      h('span', { class: 'care-text' }, h('strong', null, label), h('small', null, sub)),
      h('span', { class: 'go', html: icon('chevron') }),
    );
  return h(
    'div',
    { class: 'care-list' },
    item('paw', t('action.profile'), `${t(`stage.${stageOf(ctx.state.cat?.level ?? 1)}`)} · ${t('lvl', { level: ctx.state.cat?.level ?? 1 })}`, 'profile', 'coral'),
    item('trophy', t('action.awards'), t('awards.progress', { done, total: ACHIEVEMENT_IDS.length }), 'awards', 'gold'),
    item('book', t('action.diary'), `${ctx.state.diary.length} ✎`, 'diary', 'violet'),
  );
}

function awardsSheet(state: GameState): HTMLElement {
  const done = state.achievements.length;
  return h(
    'div',
    null,
    h('div', { class: 'progress-head' }, h('span', null, t('awards.progress', { done, total: ACHIEVEMENT_IDS.length }))),
    h('div', { class: 'progress' }, h('span', { style: { width: `${(done / ACHIEVEMENT_IDS.length) * 100}%` } })),
    h(
      'div',
      { class: 'grid awards-grid' },
      ...ACHIEVEMENT_IDS.map((id) => {
        const got = state.achievements.includes(id);
        return h(
          'div',
          { class: `card award ${got ? 'got' : ''}` },
          h('span', { class: 'award-emoji' }, ACHIEVEMENTS[id].emoji),
          h('strong', null, tk(`ach.${id}`)),
          h('span', { class: 'award-desc' }, tk(`ach.${id}.desc`)),
          priceTag(ACHIEVEMENTS[id].reward),
        );
      }),
    ),
  );
}

export function diaryText(e: DiaryEntry): string {
  const d = e.data;
  const params: Record<string, string | number> = { ...d };
  if (e.kind === 'achievement') params.title = tk(`ach.${d.id}`);
  if (e.kind === 'bond') params.tier = tk(`bond.${d.tier}`).toLowerCase();
  if (e.kind === 'best') params.game = tk(`game.${d.game}`);
  if (e.kind === 'favorite') params.food = tk(`food.${d.food}`).toLowerCase();
  if (e.kind === 'grewUp') params.stage = tk(`stage.${d.stage}`).toLowerCase();
  if (e.kind === 'skill') params.skill = tk(`skill.${d.skill}`).toLowerCase();
  return tk(`diary.${e.kind}`, params);
}

const DIARY_ICON: Record<DiaryEntry['kind'], string> = {
  adopt: '🏠',
  levelUp: '⭐',
  achievement: '🏅',
  bond: '💞',
  gift: '🎁',
  best: '🏆',
  favorite: '💖',
  hiss: '😾',
  grewUp: '🐈',
  skill: '🎓',
  box: '📦',
  bird: '🐦',
  accident: '😳',
};

function diarySheet(state: GameState): HTMLElement {
  if (!state.diary.length) return h('p', { class: 'hint' }, t('diary.empty'));
  const fmt = new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
  return h(
    'ol',
    { class: 'diary' },
    ...[...state.diary].reverse().map((e) =>
      h(
        'li',
        null,
        h('span', { class: 'diary-icon' }, DIARY_ICON[e.kind]),
        h('div', null, h('time', { datetime: new Date(e.at).toISOString() }, fmt.format(e.at)), h('p', null, diaryText(e))),
      ),
    ),
  );
}

export const daysTogether = (state: GameState, now: number): number =>
  Math.max(1, Math.floor((now - (state.cat?.adoptedAt ?? now)) / 86_400_000) + 1);

function statusSheet(ctx: AppCtx): HTMLElement {
  const s = ctx.state;
  const now = ctx.now();
  return h(
    'div',
    { class: 'status' },
    moodMeter(s, now),
    section(t('needs'), needBars(s)),
    section(t('moodlets'), moodletChips(s, now)),
    section(t('wishes'), wishCards(s, now)),
    section(t('bond'), bondBar(s)),
    section(t('skills'), skillList(s)),
  );
}

const meter = (label: string, value: number, cls: string): HTMLElement =>
  h(
    'div',
    { class: `meter ${cls}` },
    h('span', { class: 'meter-label' }, label),
    h('span', { class: 'meter-track' }, h('span', { class: 'meter-fill', style: { width: `${Math.round(value)}%` } })),
  );

function profileSheet(ctx: AppCtx): HTMLElement {
  const state = ctx.state;
  const cat = state.cat;
  if (!cat) return h('div');
  const days = daysTogether(state, ctx.now());
  const run = (fn: () => Promise<void>) => async () => {
    try {
      await fn();
    } catch {
      /* share cancelled */
    }
  };
  return h(
    'div',
    { class: 'profile' },
    h(
      'div',
      { class: 'profile-head' },
      h('div', { class: 'profile-cat', html: catSvg(cat, 'happy') }),
      h(
        'div',
        { class: 'profile-info' },
        h('span', { class: 'kicker' }, `${t(`stage.${stageOf(cat.level)}`)} · ${t('lvl', { level: cat.level })}`),
        h('h3', null, cat.name),
        h('p', null, `${t(`fur.${cat.fur}` as never)} · ${t(`eyes.${cat.eyes}` as never)} · ${t(`sex.${cat.sex}`)}`),
        h('p', null, `📅 ${days === 1 ? t('profile.togetherOne') : t('profile.together', { days })}`),
        h('p', null, `${t('profile.favorite')}: `, cat.favoriteKnown ? `${FOODS[cat.favoriteFood].emoji} ${tk(`food.${cat.favoriteFood}`)}` : `❓ ${t('profile.unknown')}`),
        h(
          'div',
          { class: 'chips' },
          ...(cat.traits.length
            ? cat.traits.map((id) => h('span', { class: 'chip', title: tk(`trait.${id}.desc`) }, `${TRAITS[id].icon} ${tk(`trait.${id}`)}`))
            : [h('span', { class: 'chip' }, `❔ ${t('profile.noTraits')}`)]),
        ),
      ),
    ),
    section(t('bond'), bondBar(state)),
    section(t('skills'), skillList(state)),
    section(
      t('profile.feelings'),
      meter(t('feel.excitement'), cat.feelings.excitement, 'excitement'),
      meter(t('feel.boredom'), cat.feelings.boredom, 'boredom'),
      meter(t('feel.annoyance'), cat.feelings.annoyance, 'annoyance'),
    ),
    section(
      t('profile.stats'),
      h(
        'div',
        { class: 'stat-grid' },
        ...(
          [
            ['🍽️', 'profile.stat.fed', state.counters.fed],
            ['🤗', 'profile.stat.petted', state.counters.petted],
            ['🕹️', 'profile.stat.games', state.counters.gamesPlayed],
            ['🌠', 'profile.stat.wishes', state.counters.wishes],
          ] as const
        ).map(([e, k, v]) => h('div', { class: 'stat-box' }, h('strong', null, `${e} ${v}`), h('span', null, t(k)))),
      ),
    ),
    h(
      'div',
      { class: 'row' },
      h('button', { class: 'btn primary', html: `${icon('image')}<span>${t('profile.card')}</span>`, onclick: run(async () => { await downloadCard(cat, days); ctx.toast(t('toast.cardSaved'), '🖼️'); }) }),
      canShareFiles() ? h('button', { class: 'btn soft', html: `${icon('share')}<span>${t('profile.share')}</span>`, onclick: run(() => shareCard(cat, days)) }) : null,
    ),
  );
}

