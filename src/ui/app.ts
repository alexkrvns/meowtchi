import { isMuted, setMuted, sfx } from '../audio';
import { ACHIEVEMENTS, INTERACTIONS, INTERACTION_IDS, stageOf, type InteractionId } from '../game/content';
import {
  adopt,
  claimDaily,
  createInitialState,
  dayKey,
  interact,
  moodLevel,
  moodOf,
  moodScore,
  pet,
  tick,
  xpToNext,
  type ActionResult,
  type GameEvent,
  type GameId,
  type GameState,
} from '../game/state';
import { randomThought, setSex, t, tk } from '../i18n';
import { clearState, loadState, saveState } from '../storage';
import { CatActor } from './actor';
import { adoptScreen } from './adopt';
import { catSvg, type Face } from './catSvg';
import type { AppCtx, SheetKind } from './context';
import { h, transition, vibrate } from './dom';
import { burst, centerOf, confetti, floatUp } from './effects';
import { openGame } from './gameShell';
import { coinSvg, icon, type IconName } from './icons';
import { attachLook } from './look';
import { MOOD_COLOR, bondBar, gemSvg, moodMeter, moodletChips, needBars, needRings, skillList, wishCards, wishText } from './panels';
import { createRoom, type RoomView } from './room';
import { buildSheet } from './sheets';

const PET_DISTANCE = 140;

export function startApp(root: HTMLElement): void {
  let state: GameState = loadState() ?? createInitialState(Date.now());
  let screenCleanup: (() => void) | null = null;
  let sheet: { kind: SheetKind; dialog: HTMLDialogElement } | null = null;
  let reaction: { face: Face; until: number } | null = null;
  let lastPurr = 0;
  let inGame = false;

  const toasts = h('div', { class: 'toasts', role: 'status', 'aria-live': 'polite' });
  document.body.append(toasts);

  function toast(text: string, ico = '🐾'): void {
    const el = h('div', { class: 'toast' }, h('span', { class: 'toast-ico' }, ico), h('span', null, text));
    toasts.append(el);
    while (toasts.children.length > 3) toasts.firstElementChild?.remove();
    setTimeout(() => {
      el.classList.add('out');
      el.addEventListener('animationend', () => el.remove());
    }, 3400);
  }

  function banner(kicker: string, title: string, emoji: string): void {
    const el = h('div', { class: 'banner' }, h('div', { class: 'banner-card' }, h('span', { class: 'banner-emoji' }, emoji), h('small', null, kicker), h('strong', null, title)));
    document.body.append(el);
    setTimeout(() => {
      el.classList.add('out');
      setTimeout(() => el.remove(), 400);
    }, 2200);
  }

  const now = (): number => Date.now();

  function setState(next: GameState): void {
    state = next;
    if (state.cat) setSex(state.cat.sex);
    saveState(state);
  }

  function dispatch(result: ActionResult, origin?: { x: number; y: number }): boolean {
    const denied = result.events.find((e) => e.type === 'denied');
    if (denied && denied.type === 'denied') {
      sfx.nope();
      toast(t(`denied.${denied.reason}`, { name: state.cat?.name ?? '' }), '🙀');
      return false;
    }
    setState(result.state);
    for (const e of result.events) handleEvent(e, origin);
    render();
    return true;
  }

  function handleEvent(e: GameEvent, origin?: { x: number; y: number }): void {
    const name = state.cat?.name ?? '';
    const c = catCenter();
    switch (e.type) {
      case 'levelUp':
        sfx.levelUp();
        confetti();
        banner(t('level'), String(e.level), '⭐');
        toast(t('toast.levelUp', { level: e.level, coins: e.coins }), '⭐');
        break;
      case 'achievement':
        sfx.coin();
        toast(t('toast.achievement', { title: tk(`ach.${e.id}`), reward: e.reward }), ACHIEVEMENTS[e.id].emoji);
        if (origin) floatUp(origin.x, origin.y, `+${e.reward}`, 'gold');
        break;
      case 'wokeUp':
        sfx.meow();
        toast(t('toast.wokeUp', { name }), '☀️');
        break;
      case 'hiss':
        sfx.hiss();
        vibrate([50, 30, 50]);
        react('hiss', 1400);
        toast(t('toast.hiss', { name }), '😾');
        break;
      case 'scratch':
        sfx.hiss();
        vibrate([80, 40, 80]);
        react('hiss', 1600);
        scratchMarks();
        toast(t('toast.scratch'), '😼');
        break;
      case 'purr':
        if (performance.now() - lastPurr > 1600) {
          sfx.purr();
          lastPurr = performance.now();
        }
        react('purr', 900);
        break;
      case 'interact': {
        const fx: Record<InteractionId, () => void> = {
          talk: () => sfx.meow(),
          boop: () => sfx.squeak(),
          yarn: () => sfx.pop(),
          brush: () => sfx.purr(),
          treat: () => sfx.coin(),
          bellyRub: () => sfx.purr(),
        };
        fx[e.id]();
        burst(c.x, c.y - 50, [INTERACTIONS[e.id].emoji, '💗'], 4);
        react(e.id === 'treat' ? 'eat' : 'purr', 1200);
        break;
      }
      case 'favorite':
        burst(c.x, c.y - 60, ['💖', '✨', '💕'], 7);
        toast(t(e.first ? 'toast.favoriteFirst' : 'toast.favorite', { name }), '💖');
        if (e.first) sfx.levelUp();
        break;
      case 'gift':
        sfx.coin();
        sfx.meow();
        burst(c.x, c.y, ['🎁', '✨'], 4);
        toast(t('toast.gift', { name, coins: e.coins }), '🎁');
        break;
      case 'bond':
        sfx.levelUp();
        burst(c.x, c.y - 60, ['💞', '💗', '💓'], 8);
        toast(t('toast.bond', { name, tier: t(`bond.${e.tier}`) }), '💞');
        break;
      case 'newBest':
        toast(t('toast.newBest', { score: e.score }), '🏆');
        break;
      case 'daily':
        sfx.coin();
        toast(t('toast.daily', { streak: e.streak, coins: e.coins }), '📅');
        break;
      case 'wish':
        sfx.pop();
        toast(t('toast.wish', { text: wishText(e.wish) }), '🌠');
        break;
      case 'wishGranted':
        sfx.levelUp();
        burst(c.x, c.y - 70, ['🌠', '✨', '⭐'], 8);
        toast(t('toast.wishGranted', { coins: e.wish.reward }), '🌠');
        break;
      case 'skill':
        sfx.coin();
        toast(t('toast.skill', { skill: t(`skill.${e.skill}`), level: e.level }), '🎓');
        break;
      case 'grewUp':
        sfx.levelUp();
        confetti();
        banner(t(`stage.${e.stage}`), name, '🐈');
        toast(t('toast.grewUp', { name, stage: t(`stage.${e.stage}`).toLowerCase() }), '🐈');
        break;
      case 'litter':
        actor?.request('litter', 3000);
        break;
      case 'accident':
        sfx.nope();
        toast(t('toast.accident'), '😳');
        break;
      case 'bird':
        room?.el.classList.add('bird-visit');
        setTimeout(() => room?.el.classList.remove('bird-visit'), 9000);
        actor?.request('window', 7000);
        toast(t('toast.bird'), '🐦');
        break;
      case 'box':
        sfx.pop();
        actor?.request('box', 15000);
        toast(t('toast.box', { name }), '📦');
        break;
      case 'moodlet':
      case 'denied':
        break;
    }
  }

  function react(face: 'purr' | 'hiss' | 'eat', ms: number): void {
    reaction = { face, until: performance.now() + ms };
    renderCat();
    setTimeout(renderCat, ms + 20);
  }

  function scratchMarks(): void {
    const el = h('div', { class: 'scratch', html: '<svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M20 10 L42 90 M38 6 L58 88 M56 8 L74 86"/></svg>' });
    document.body.append(el);
    setTimeout(() => el.remove(), 1200);
  }

  // ----- home view -----
  let room: RoomView | null = null;
  let actor: CatActor | null = null;
  let hudEls: { mood?: HTMLElement; level?: HTMLElement; coins?: HTMLElement; avatar?: HTMLElement } = {};
  let sidebar: HTMLElement | null = null;
  let strip: HTMLElement | null = null;
  let wishLayer: HTMLElement | null = null;
  let pie: HTMLElement | null = null;
  let catKey = '';
  let lastMood = '';
  let shownCoins = 0;

  function catCenter(): { x: number; y: number } {
    return actor ? centerOf(actor.host) : { x: innerWidth / 2, y: innerHeight / 2 };
  }

  const ctx: AppCtx = {
    get state() {
      return state;
    },
    dispatch,
    toast,
    openSheet,
    closeSheet,
    startGame,
    react,
    goTo: (spot, stay) => actor?.request(spot, stay),
    catCenter,
    now,
  };

  function currentFace(): Face {
    if (!state.cat) return 'content';
    if (reaction && performance.now() < reaction.until) return reaction.face;
    reaction = null;
    return moodOf(state.cat);
  }

  function renderCat(): void {
    if (!actor || !state.cat) return;
    const cat = state.cat;
    const face = currentFace();
    const dirt = cat.hygiene < 40 ? (40 - cat.hygiene) / 30 : 0;
    const key = [cat.fur, cat.eyes, cat.outfit.head, cat.outfit.face, cat.outfit.neck, face, dirt.toFixed(1)].join('|');
    if (key === catKey) return;
    catKey = key;
    actor.host.innerHTML = catSvg(cat, face, { dirt });
    actor.el.dataset.face = face;
  }

  function showThought(text?: string): void {
    if (!actor || !state.cat) return;
    const b = actor.bubble;
    b.textContent = text ?? randomThought(moodOf(state.cat), state.cat.traits);
    b.classList.remove('show');
    void b.offsetWidth;
    b.classList.add('show');
  }

  function animateCoins(target: number): void {
    if (!hudEls.coins) return;
    const el = hudEls.coins;
    const from = shownCoins;
    shownCoins = target;
    const start = performance.now();
    const step = (time: number): void => {
      const k = Math.min(1, (time - start) / 600);
      const eased = 1 - (1 - k) ** 3;
      el.textContent = String(Math.round(from + (target - from) * eased));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    const pill = el.parentElement;
    pill?.classList.remove('bump');
    void pill?.offsetWidth;
    pill?.classList.add('bump');
  }

  const panel = (title: string | null, ...children: HTMLElement[]): HTMLElement =>
    h('section', { class: 'panel glass' }, title ? h('h3', { class: 'panel-title' }, title) : null, ...children);

  function render(): void {
    if (inGame || !state.cat) return;
    const cat = state.cat;
    const t0 = now();
    renderCat();
    const mood = moodOf(cat);
    if (mood !== lastMood) {
      if (lastMood) showThought();
      lastMood = mood;
    }
    const level = moodLevel(moodScore(state, t0));
    document.documentElement.style.setProperty('--mood', MOOD_COLOR[level]);
    hudEls.mood?.replaceChildren(moodMeter(state, t0));
    if (hudEls.level) {
      hudEls.level.style.setProperty('--xp', String(cat.xp / xpToNext(cat.level)));
      hudEls.level.querySelector('strong')!.textContent = String(cat.level);
    }
    if (shownCoins !== state.coins) animateCoins(state.coins);
    if (actor) actor.el.dataset.stage = stageOf(cat.level);
    room?.update({
      wallpaper: state.room.wallpaper,
      furniture: state.room.furniture,
      asleep: cat.asleep,
      litter: state.room.litter,
      puddle: state.room.puddle,
      box: state.room.boxUntil > t0,
    });
    const portraitKey = `${cat.fur}|${cat.eyes}|${cat.outfit.head}`;
    if (room && room.el.dataset.portrait !== portraitKey) {
      room.el.dataset.portrait = portraitKey;
      room.setPortrait(catSvg({ ...cat, outfit: { head: cat.outfit.head, face: null, neck: null } }, 'happy', { className: 'mini' }));
      if (hudEls.avatar) hudEls.avatar.innerHTML = catSvg({ ...cat, outfit: { head: null, face: null, neck: null } }, 'happy', { className: 'mini' });
    }
    sidebar?.replaceChildren(
      panel(null, moodMeter(state, t0), moodletChips(state, t0)),
      panel(t('needs'), needBars(state)),
      panel(t('wishes'), wishCards(state, t0)),
      panel(t('bond'), bondBar(state), h('div', { class: 'spacer' }), skillList(state)),
    );
    strip?.replaceChildren(
      h('span', { class: 'strip-gem', style: { '--mood': MOOD_COLOR[level] }, html: gemSvg() }),
      needRings(state),
      h('span', { class: 'strip-more', html: icon('chevron') }),
    );
    wishLayer?.replaceChildren(wishCards(state, t0, true));
    if (sheet) refreshSheet();
  }

  // ----- sheets -----
  function openSheet(kind: SheetKind): void {
    closePie();
    if (sheet && sheet.kind === kind) {
      refreshSheet();
      return;
    }
    closeSheet(true);
    const dialog = h('dialog', { class: `sheet sheet-${kind}` }) as HTMLDialogElement;
    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) closeSheet();
    });
    dialog.addEventListener('cancel', (e) => {
      e.preventDefault();
      closeSheet();
    });
    document.body.append(dialog);
    sheet = { kind, dialog };
    refreshSheet();
    dialog.showModal();
  }

  function refreshSheet(): void {
    if (!sheet) return;
    const { title, body } = buildSheet(sheet.kind, ctx);
    const scroller = sheet.dialog.querySelector('.sheet-body');
    const scroll = scroller?.scrollTop ?? 0;
    sheet.dialog.replaceChildren(
      h('div', { class: 'sheet-grip', 'aria-hidden': 'true' }),
      h('header', { class: 'sheet-head' }, h('h2', null, title), h('button', { class: 'icon-btn', 'aria-label': t('close'), html: icon('close'), onclick: () => closeSheet() })),
      h('div', { class: 'sheet-body' }, body),
    );
    const next = sheet.dialog.querySelector('.sheet-body');
    if (next) next.scrollTop = scroll;
  }

  function closeSheet(instant = false): void {
    if (!sheet) return;
    const { dialog } = sheet;
    sheet = null;
    if (instant) {
      dialog.remove();
      return;
    }
    dialog.classList.add('closing');
    setTimeout(() => dialog.remove(), 240);
  }

  // ----- pie menu (interactions) -----
  function openPie(): void {
    if (!actor || !state.cat) return;
    closePie();
    actor.hold(8000);
    const c = catCenter();
    const items = INTERACTION_IDS.map((id, i) => {
      const price = (INTERACTIONS[id] as { price?: number }).price;
      return h(
        'button',
        {
          class: 'pie-item',
          style: { '--i': String(i), '--n': String(INTERACTION_IDS.length) },
          onclick: (e: MouseEvent) => {
            e.stopPropagation();
            closePie();
            dispatch(interact(state, id, now()), { x: e.clientX, y: e.clientY });
          },
        },
        h('span', { class: 'pie-emoji' }, INTERACTIONS[id].emoji),
        h('span', { class: 'pie-label' }, tk(`int.${id}`)),
        price ? h('span', { class: 'pie-price', html: `${coinSvg()}${price}` }) : null,
      );
    });
    pie = h(
      'div',
      { class: 'pie', style: { '--cx': `${c.x}px`, '--cy': `${c.y}px` }, onclick: () => closePie() },
      h('div', { class: 'pie-ring' }, h('div', { class: 'pie-center' }, state.cat.name), ...items),
    );
    document.body.append(pie);
    sfx.pop();
  }

  function closePie(): void {
    pie?.remove();
    pie = null;
  }

  // ----- games -----
  function startGame(id: GameId): void {
    inGame = true;
    openGame(id, ctx, () => {
      inGame = false;
      catKey = '';
      render();
    });
  }

  function claimToday(): void {
    const r = claimDaily(state, now());
    if (!r.events.some((e) => e.type === 'denied')) dispatch(r);
  }

  // ----- petting by stroking, tap for the pie menu -----
  function attachPetting(host: HTMLElement): void {
    let dist = 0;
    let downAt: { x: number; y: number } | null = null;
    let moved = 0;
    let last: { x: number; y: number } | null = null;
    let lastPet = 0;
    const doPet = (x: number, y: number): void => {
      if (performance.now() - lastPet < 280) return;
      lastPet = performance.now();
      actor?.hold(3000);
      const ok = dispatch(pet(state, now()));
      if (ok && reaction?.face !== 'hiss') floatUp(x, y - 10, Math.random() < 0.5 ? '💗' : '💕', 'heart');
    };
    host.addEventListener('pointerdown', (e) => {
      downAt = { x: e.clientX, y: e.clientY };
      moved = 0;
    });
    host.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch' && !downAt) return;
      if (last) {
        const d = Math.hypot(e.clientX - last.x, e.clientY - last.y);
        dist += d;
        if (downAt) moved += d;
      }
      last = { x: e.clientX, y: e.clientY };
      if (dist > PET_DISTANCE) {
        dist = 0;
        doPet(e.clientX, e.clientY);
      }
    });
    host.addEventListener('pointerup', () => {
      if (downAt && moved < 24) openPie();
      downAt = null;
    });
    host.addEventListener('pointerleave', () => {
      last = null;
      dist = 0;
    });
    host.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openPie();
      }
    });
  }

  // ----- screens -----
  function mountHome(): void {
    screenCleanup?.();
    const cat = state.cat!;
    setSex(cat.sex);
    catKey = '';
    lastMood = '';
    shownCoins = state.coins;
    room = createRoom();
    actor = new CatActor(room, () => state);
    actor.host.setAttribute('aria-label', t('petHint', { name: cat.name }));
    attachPetting(actor.host);
    const detachLook = attachLook(actor.host);

    hudEls = {
      mood: h('div', { class: 'hud-mood' }),
      level: h('div', { class: 'level-ring glass', title: t('level') }, h('strong', null, '1')),
      coins: h('strong', null, String(state.coins)),
      avatar: h('span', { class: 'avatar' }),
    };
    const hud = h(
      'header',
      { class: 'hud' },
      h('button', { class: 'hud-cat glass', onclick: () => openSheet(innerWidth >= 1024 ? 'profile' : 'status') }, hudEls.avatar!, hudEls.mood!),
      h(
        'div',
        { class: 'hud-right' },
        h('div', { class: 'coins glass', title: t('coins') }, h('span', { class: 'coin-wrap', html: coinSvg() }), hudEls.coins!),
        hudEls.level!,
        soundButton(),
        resetButton(),
      ),
    );

    wishLayer = h('button', { class: 'wish-layer', 'aria-label': t('wishes'), onclick: () => openSheet('status') });
    const roomWrap = h('div', { class: 'room-wrap' }, room.el, wishLayer);
    sidebar = h('aside', { class: 'sidebar' });
    strip = h('button', { class: 'strip glass', 'aria-label': t('needs'), onclick: () => openSheet('status') });

    const dockBtn = (ico: IconName, label: string, kind: SheetKind, cls = ''): HTMLElement =>
      h('button', { class: `dock-btn ${cls}`, onclick: () => openSheet(kind) }, h('span', { class: 'dock-ico', html: icon(ico) }), h('span', { class: 'dock-label' }, label));
    const dock = h(
      'nav',
      { class: 'dock glass', 'aria-label': 'Actions' },
      dockBtn('bowl', t('action.feed'), 'food', 'tone-coral'),
      dockBtn('sparkles', t('action.care'), 'care', 'tone-sky'),
      dockBtn('yarn', t('action.play'), 'play', 'play-btn'),
      dockBtn('bag', t('action.shop'), 'shop', 'tone-violet'),
      dockBtn('grid', t('action.more'), 'more', 'tone-gold'),
    );

    const app = h('main', { class: 'app' }, hud, h('div', { class: 'stage-wrap' }, roomWrap, strip, dock), sidebar);
    root.replaceChildren(app);
    render();
    setTimeout(() => showThought(), 1200);

    const thoughtTimer = setInterval(() => {
      if (!inGame && !sheet && !pie && Math.random() < 0.55) showThought();
    }, 9000);

    screenCleanup = () => {
      clearInterval(thoughtTimer);
      detachLook();
      actor?.destroy();
      room?.destroy();
      closePie();
      room = null;
      actor = null;
      sidebar = strip = wishLayer = null;
      hudEls = {};
    };
  }

  function mountAdopt(): void {
    screenCleanup?.();
    const view = adoptScreen((choice) => {
      transition(() => {
        setState(adopt(state, choice, now()));
        mountHome();
        claimToday();
      });
      sfx.meow();
      setTimeout(() => confetti(innerWidth / 2, innerHeight / 2), 300);
    });
    root.replaceChildren(view.el);
    screenCleanup = view.destroy;
  }

  function soundButton(): HTMLElement {
    const btn = h('button', { class: 'icon-btn glass', 'aria-label': t('settings.sound') });
    const paint = (): void => {
      btn.innerHTML = icon(isMuted() ? 'soundOff' : 'soundOn');
      btn.title = isMuted() ? t('settings.sound.off') : t('settings.sound.on');
    };
    paint();
    btn.addEventListener('click', () => {
      setMuted(!isMuted());
      paint();
      sfx.pop();
    });
    return btn;
  }

  function resetButton(): HTMLElement {
    const btn = h('button', { class: 'icon-btn glass', 'aria-label': t('settings.reset'), title: t('settings.reset'), html: icon('reset') });
    btn.addEventListener('click', () => {
      if (!confirm(t('settings.resetConfirm', { name: state.cat?.name ?? '' }))) return;
      clearState();
      state = { ...createInitialState(now()), coins: Math.max(state.coins, 30) };
      closeSheet(true);
      transition(mountAdopt);
    });
    return btn;
  }

  // ----- keyboard -----
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closePie();
    if (!state.cat || inGame || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target instanceof HTMLInputElement || sheet) return;
    const map: Record<string, () => void> = {
      f: () => openSheet('food'),
      p: () => openSheet('play'),
      c: () => openSheet('care'),
      s: () => openSheet('shop'),
      m: () => openSheet('more'),
      i: () => openPie(),
    };
    map[e.key.toLowerCase()]?.();
  });

  // ----- boot -----
  document.title = `Meowtchi · ${t('tagline')}`;
  const awayMin = (now() - state.lastTick) / 60000;
  if (state.cat) {
    setSex(state.cat.sex);
    setState(tick(state, now()).state);
    mountHome();
    claimToday();
    if (awayMin > 30)
      setTimeout(() => {
        sfx.meow();
        toast(t('toast.welcomeBack', { name: state.cat?.name ?? '' }), '💛');
      }, 700);
  } else {
    mountAdopt();
  }

  let today = dayKey(now());
  setInterval(() => {
    if (!state.cat) return;
    const r = tick(state, now());
    setState(r.state);
    if (!inGame) for (const e of r.events) handleEvent(e);
    if (dayKey(now()) !== today) {
      today = dayKey(now());
      claimToday();
    }
    render();
  }, 1000);

  addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && state.cat) saveState(state);
  });
}
