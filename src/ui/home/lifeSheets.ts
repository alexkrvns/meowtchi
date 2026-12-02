import { sfx } from '../../core/audio';
import { ApiError, account, addFriendCode, ensureAccount, fetchRoom, friendCodes, normalizeCode, publish, removeFriendCode, shareLink, type RoomData } from '../../core/online';
import { t, tk } from '../../core/i18n';
import {
  ADVENTURES,
  ADVENTURE_IDS,
  ASPIRATIONS,
  ASPIRATION_IDS,
  NEIGHBORS,
  NEIGHBOR_IDS,
  POTIONS,
  POTION_IDS,
  REWARD_TRAITS,
  REWARD_TRAIT_IDS,
  friendTier,
  type Goal,
} from '../../game/content';
import {
  adventureOdds,
  buyReward,
  chooseAspiration,
  currentTier,
  dailyProgress,
  goalProgress,
  inviteFriend,
  startAdventure,
  usePotion,
  type GameState,
} from '../../game';
import { h } from '../lib/dom';
import { icon } from '../lib/icons';
import { catSvg } from '../scene/catSvg';
import type { AppCtx } from './context';

type GoalsTab = 'aspiration' | 'today' | 'rewards';
let goalsTab: GoalsTab = 'aspiration';

export const goalText = (goal: Goal): string => {
  switch (goal.kind) {
    case 'counter':
      return tk(`goal.counter.${goal.key}`, { n: goal.n });
    case 'skill':
      return t('goal.skill', { skill: tk(`skill.${goal.key}`), n: goal.n });
    case 'best':
      return t('goal.best', { game: tk(`game.${goal.key}`), n: goal.n });
    case 'friends':
      return t('goal.friends', { n: goal.n, tier: tk(`friend.${goal.tier >= 85 ? 'bestFriend' : 'friend'}`) + (goal.n > 1 ? 's' : '') });
    default:
      return tk(`goal.${goal.kind}`, { n: goal.n });
  }
};

const progressRow = (label: string, cur: number, n: number, emoji = ''): HTMLElement => {
  const done = cur >= n;
  return h(
    'div',
    { class: `goal-row ${done ? 'done' : ''}` },
    h('span', { class: 'goal-check', html: done ? icon('check') : emoji }),
    h('span', { class: 'goal-text' }, h('strong', null, label), h('span', { class: 'goal-bar' }, h('span', { style: { width: `${Math.min(100, (cur / n) * 100)}%` } }))),
    h('span', { class: 'goal-count' }, `${Math.min(cur, n)}/${n}`),
  );
};

const pointsBadge = (n: number): HTMLElement => h('span', { class: 'points-badge' }, `🌟 ${Math.floor(n)}`);

export function goalsSheet(ctx: AppCtx): HTMLElement {
  const s = ctx.state;
  const tabs = h(
    'div',
    { class: 'tabs' },
    ...(['aspiration', 'today', 'rewards'] as const).map((tab) =>
      h('button', { class: `tab ${tab === goalsTab ? 'active' : ''}`, onclick: () => { goalsTab = tab; ctx.openSheet('goals'); } }, t(`goals.tab.${tab}`)),
    ),
  );
  const body = goalsTab === 'aspiration' ? aspirationTab(ctx, s) : goalsTab === 'today' ? todayTab(s) : rewardsTab(ctx, s);
  return h('div', null, tabs, body);
}

function aspirationTab(ctx: AppCtx, s: GameState): HTMLElement {
  const name = s.cat?.name ?? '';
  if (!s.aspiration) {
    return h(
      'div',
      null,
      h('p', { class: 'hint left' }, t('goals.pick', { name })),
      h(
        'div',
        { class: 'asp-grid' },
        ...ASPIRATION_IDS.map((id) => {
          const a = ASPIRATIONS[id];
          const done = s.aspirationTiers[id] ?? 0;
          return h(
            'button',
            { class: 'card asp-card', onclick: () => { if (ctx.dispatch(chooseAspiration(ctx.state, id, ctx.now()))) sfx.levelUp(); } },
            h('span', { class: 'asp-emoji' }, a.emoji),
            h('strong', null, tk(`asp.${id}`)),
            h('small', null, tk(`asp.${id}.desc`)),
            h('span', { class: 'asp-reward' }, `${REWARD_TRAITS[a.trait].emoji} ${tk(`rt.${a.trait}`)}`),
            done ? h('span', { class: 'asp-progress' }, `${done}/4`) : null,
          );
        }),
      ),
    );
  }
  const id = s.aspiration;
  const a = ASPIRATIONS[id];
  const cur = currentTier(s);
  const tiersDone = s.aspirationTiers[id] ?? 0;
  return h(
    'div',
    { class: 'asp-current' },
    h(
      'div',
      { class: 'asp-hero' },
      h('span', { class: 'asp-emoji big' }, a.emoji),
      h('div', null, h('span', { class: 'kicker' }, cur ? t('goals.tier', { tier: cur.tier + 1 }) : '✓'), h('h3', null, tk(`asp.${id}`)), h('p', { class: 'muted small' }, tk(`asp.${id}.desc`))),
    ),
    h('div', { class: 'tier-track' }, ...a.tiers.map((_, i) => h('span', { class: `tier-dot ${i < tiersDone ? 'done' : i === tiersDone ? 'current' : ''}` }, String(i + 1)))),
    cur
      ? h('div', { class: 'goal-list' }, ...cur.goals.map((g) => { const [c, n] = goalProgress(s, g); return progressRow(goalText(g), c, n, '🎯'); }))
      : h('p', { class: 'goal-complete' }, `🏆 ${t('goals.done', { name, trait: tk(`rt.${a.trait}`) })}`),
    h('div', { class: 'asp-final' }, h('small', null, t('goals.reward')), h('strong', null, `${REWARD_TRAITS[a.trait].emoji} ${tk(`rt.${a.trait}`)}`), h('span', { class: 'muted small' }, tk(`rt.${a.trait}.desc`))),
    h('div', { class: 'row' }, h('button', { class: 'btn soft small', onclick: () => { ctx.dispatch({ state: { ...ctx.state, aspiration: null }, events: [] }); } }, t('goals.change'))),
  );
}

function todayTab(s: GameState): HTMLElement {
  if (!s.dailyGoals.length) return h('p', { class: 'hint' }, t('goals.noGoals'));
  const all = s.dailyGoals.every((g) => g.done);
  return h(
    'div',
    null,
    h('p', { class: 'hint left' }, all ? `🎉 ${t('goals.allDone')}` : t('goals.todayHint')),
    h('div', { class: 'goal-list' }, ...s.dailyGoals.map((g, i) => progressRow(tk(`goal.counter.${g.key}`, { n: g.n }), g.done ? g.n : dailyProgress(s, i), g.n, g.emoji))),
  );
}

function rewardsTab(ctx: AppCtx, s: GameState): HTMLElement {
  return h(
    'div',
    null,
    h('div', { class: 'points-hero' }, pointsBadge(s.points), h('p', { class: 'muted small' }, t('goals.pointsHint'))),
    h('h4', { class: 'sheet-sub' }, t('goals.traits')),
    h(
      'div',
      { class: 'reward-grid' },
      ...REWARD_TRAIT_IDS.map((id) => {
        const rt = REWARD_TRAITS[id];
        const owned = s.rewardTraits.includes(id);
        return h(
          'div',
          { class: `card reward ${owned ? 'owned' : ''}` },
          h('span', { class: 'reward-emoji' }, rt.emoji),
          h('strong', null, tk(`rt.${id}`)),
          h('small', null, tk(`rt.${id}.desc`)),
          owned
            ? h('span', { class: 'badge owned', html: `${icon('check')}${t('goals.owned')}` })
            : rt.price === null
              ? h('span', { class: 'badge' }, t('goals.fromAspiration'))
              : h('button', { class: 'btn small primary', disabled: s.points < rt.price, onclick: () => { if (ctx.dispatch(buyReward(ctx.state, id, ctx.now()))) sfx.levelUp(); } }, `🌟 ${rt.price}`),
        );
      }),
    ),
    h('h4', { class: 'sheet-sub' }, t('goals.potions')),
    h(
      'div',
      { class: 'reward-grid' },
      ...POTION_IDS.map((id) =>
        h(
          'div',
          { class: 'card reward' },
          h('span', { class: 'reward-emoji' }, POTIONS[id].emoji),
          h('strong', null, tk(`potion.${id}`)),
          h('small', null, tk(`potion.${id}.desc`)),
          h('button', { class: 'btn small primary', disabled: s.points < POTIONS[id].price, onclick: () => { if (ctx.dispatch(usePotion(ctx.state, id, ctx.now()))) sfx.levelUp(); } }, `🌟 ${POTIONS[id].price}`),
        ),
      ),
    ),
  );
}

export function adventuresSection(ctx: AppCtx): HTMLElement {
  const s = ctx.state;
  const cat = s.cat;
  if (!cat) return h('div');
  return h(
    'section',
    { class: 'sheet-section' },
    h('h4', { class: 'sheet-sub' }, t('adv.title')),
    h('p', { class: 'hint left' }, t('adv.hint', { name: cat.name })),
    h(
      'div',
      { class: 'adv-list' },
      ...ADVENTURE_IDS.map((id) => {
        const a = ADVENTURES[id];
        const locked = cat.level < a.level;
        return h(
          'div',
          { class: `card adv-card adv-${id} ${locked ? 'locked' : ''}` },
          h('span', { class: 'adv-emoji' }, a.emoji),
          h(
            'span',
            { class: 'adv-text' },
            h('strong', null, tk(`adv.${id}`)),
            h(
              'span',
              { class: 'adv-meta' },
              h('span', { class: 'pill' }, `⏱ ${t('adv.minutes', { n: a.minutes })}`),
              h('span', { class: 'pill' }, `⚡ ${t('adv.energy', { n: a.energy })}`),
              locked ? null : h('span', { class: 'pill' }, `🍀 ${t('adv.odds', { n: Math.round(adventureOdds(s, id) * 100) })}`),
            ),
          ),
          locked
            ? h('span', { class: 'badge', html: `${icon('lock')}${t('lvl', { level: a.level })}` })
            : h('button', {
                class: 'btn small primary',
                disabled: !!s.adventure,
                onclick: () => {
                  if (ctx.dispatch(startAdventure(ctx.state, id, ctx.now()))) {
                    sfx.meow();
                    ctx.closeSheet();
                  }
                },
              }, t('adv.go')),
        );
      }),
    ),
  );
}

const roomCache = new Map<string, { data?: RoomData; error?: string; at: number }>();

function loadRoom(ctx: AppCtx, code: string): void {
  const hit = roomCache.get(code);
  if (hit && Date.now() - hit.at < 60_000) return;
  roomCache.set(code, { ...hit, at: Date.now() });
  fetchRoom(code)
    .then((data) => roomCache.set(code, { data, at: Date.now() }))
    .catch((err) => roomCache.set(code, { error: err instanceof ApiError && err.status === 404 ? t('online.notFound') : t('online.offline'), at: Date.now() }))
    .finally(() => ctx.openSheet('friends'));
}

function onlineSection(ctx: AppCtx): HTMLElement {
  const name = ctx.state.cat?.name ?? '';
  const acc = account();
  if (!acc) {
    return h(
      'section',
      { class: 'card online-card' },
      h('strong', null, `🌍 ${t('online.title')}`),
      h('p', { class: 'muted small' }, t('online.connectHint')),
      h('button', {
        class: 'btn primary',
        onclick: async () => {
          try {
            await ensureAccount();
            await publish(ctx.state, ctx.now());
            sfx.levelUp();
          } catch (err) {
            ctx.toast(err instanceof ApiError && err.status === 429 ? t('online.tooMany') : t('online.offline'), '📡');
          }
          ctx.openSheet('friends');
        },
      }, t('online.connect')),
    );
  }
  const input = h('input', { class: 'input', placeholder: t('online.placeholder'), maxlength: '9', autocapitalize: 'characters', spellcheck: 'false' });
  const add = (): void => {
    const code = normalizeCode(input.value);
    if (!code) return ctx.toast(t('online.badCode'), '🤔');
    if (!addFriendCode(code)) {
      input.value = '';
      return ctx.toast(t('online.ownLink'), '🏠');
    }
    sfx.pop();
    loadRoom(ctx, code);
    ctx.openSheet('friends');
  };
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') add();
  });
  const codes = friendCodes();
  codes.forEach((c) => loadRoom(ctx, c));
  return h(
    'section',
    { class: 'online' },
    h(
      'div',
      { class: 'card online-card' },
      h('small', { class: 'kicker' }, t('online.yourCode')),
      h('span', { class: 'friend-code' }, acc.code),
      h('p', { class: 'muted small' }, t('online.hint', { name })),
      h(
        'div',
        { class: 'row' },
        h('button', {
          class: 'btn soft small',
          onclick: async () => {
            await navigator.clipboard?.writeText(shareLink(acc.code)).catch(() => {});
            ctx.toast(t('online.copied'), '🔗');
          },
        }, `🔗 ${t('online.copy')}`),
        typeof navigator.share === 'function'
          ? h('button', { class: 'btn soft small', onclick: () => void navigator.share({ title: 'Meowtchi', text: `Come visit ${name}!`, url: shareLink(acc.code) }).catch(() => {}) }, `📤 ${t('online.share')}`)
          : null,
      ),
    ),
    h('div', { class: 'add-friend' }, input, h('button', { class: 'btn primary small', onclick: add }, t('online.add'))),
    codes.length
      ? h(
          'div',
          { class: 'friend-list' },
          ...codes.map((code) => {
            const entry = roomCache.get(code);
            const snap = entry?.data?.snapshot;
            return h(
              'div',
              { class: 'card friend' },
              h('span', { class: 'friend-face', html: snap ? catSvg({ fur: snap.fur as never, eyes: snap.eyes as never, outfit: { head: null, face: null, neck: null } }, 'happy', { className: 'mini' }) : '…' }),
              h('span', { class: 'friend-text' }, h('strong', null, snap?.name ?? code), h('small', null, snap ? `${t('lvl', { level: snap.level })} · ${code}` : entry?.error ?? '…')),
              h(
                'span',
                { class: 'row tight' },
                h('button', { class: 'btn small primary', disabled: !snap, onclick: () => { ctx.closeSheet(); ctx.visit(code); } }, t('online.visit')),
                h('button', { class: 'icon-btn small', title: t('online.remove'), 'aria-label': t('online.remove'), html: icon('close'), onclick: () => { removeFriendCode(code); ctx.openSheet('friends'); } }),
              ),
            );
          }),
        )
      : h('p', { class: 'muted small' }, t('online.empty')),
  );
}

export function friendsSheet(ctx: AppCtx): HTMLElement {
  const s = ctx.state;
  return h(
    'div',
    null,
    onlineSection(ctx),
    h('h4', { class: 'sheet-sub' }, t('friends.neighbors')),
    h('p', { class: 'hint left' }, t('friends.hint')),
    h(
      'div',
      { class: 'friend-list' },
      ...NEIGHBOR_IDS.map((id) => {
        const n = NEIGHBORS[id];
        const known = s.friends[id] !== undefined;
        const v = s.friends[id] ?? 0;
        const here = s.visitor?.id === id;
        return h(
          'div',
          { class: `card friend ${known ? '' : 'unknown'}` },
          h('span', { class: 'friend-face', html: known ? catSvg({ fur: n.fur, eyes: n.eyes, outfit: { head: null, face: null, neck: null } }, 'happy', { className: 'mini' }) : '?' }),
          h(
            'span',
            { class: 'friend-text' },
            h('strong', null, known ? n.name : t('friends.unknown')),
            known ? h('small', null, `${tk(`trait.${n.trait}`)} · ${tk(`friend.${friendTier(v)}`)}`) : null,
            known ? h('span', { class: 'friend-bar' }, h('span', { style: { width: `${Math.max(0, v)}%` } })) : null,
          ),
          here
            ? h('span', { class: 'badge owned' }, t('friends.here'))
            : known && v >= 30
              ? h('button', { class: 'btn small soft', disabled: !!s.visitor || !!s.adventure, onclick: () => { if (ctx.dispatch(inviteFriend(ctx.state, id, ctx.now()))) { sfx.meow(); ctx.closeSheet(); } } }, t('friends.invite'))
              : null,
        );
      }),
    ),
  );
}
