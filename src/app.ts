import { sfx } from './core/audio';
import { setSex, t } from './core/i18n';
import { clearState, loadState, saveState } from './core/storage';
import { Store } from './core/store';
import { account, ackInbox, addFriendCode, fetchInbox, friendCodes, isOwnCode, normalizeCode, publish, toSnapshot } from './core/online';
import { STAT_KEYS, giveGift, receiveVisits, adopt, claimDaily, createInitialState, dayKey, tick, type ActionResult, type GameId, type StatKey } from './game';
import { transition } from './ui/lib/dom';
import { confetti, floatUp } from './ui/lib/effects';
import { toast } from './ui/lib/feedback';
import type { AppCtx, SheetKind } from './ui/home/context';
import { createEventFx } from './ui/home/eventFx';
import { createLaser } from './ui/home/laser';
import { createObjectHandlers } from './ui/home/objects';
import { createPie } from './ui/home/pie';
import { SheetHost } from './ui/home/sheetHost';
import { HomeView } from './ui/home/view';
import { openGame } from './ui/minigames/shell';
import { adoptScreen } from './ui/screens/adopt';
import { titleScreen } from './ui/screens/title';
import { visitScreen } from './ui/screens/visit';

const TICK_MS = 1000;
const LIVE_SHEET_EVERY = 5;
const STAT_FX: Record<StatKey, string> = { hunger: '🍗', fun: '⭐', energy: '⚡', hygiene: '💧', social: '💗', bladder: '🚽' };
const WELCOME_BACK_MIN = 30;
const PUBLISH_MS = 60_000;
const INBOX_MS = 90_000;
const SHORTCUTS: Record<string, SheetKind | 'pie'> = { f: 'food', p: 'play', c: 'care', s: 'shop', m: 'more', i: 'pie' };

export function startApp(root: HTMLElement): void {
  const now = (): number => Date.now();
  const store = new Store(loadState() ?? createInitialState(now()), (state) => {
    saveState(state);
    if (state.cat) setSex(state.cat.sex);
  });

  let view: HomeView | null = null;
  let leaveScreen: (() => void) | null = null;
  let inGame = false;

  const ctx: AppCtx = {
    get state() {
      return store.state;
    },
    dispatch: (result: ActionResult, origin) => dispatchWithFx(result, origin),
    toast,
    openSheet: (kind) => {
      pie.close();
      sheets.show(kind);
    },
    closeSheet: () => sheets.close(),
    startGame,
    react: (face, ms) => view?.react(face, ms),
    goTo: (spot, stay) => view?.actor.request(spot, stay),
    performTrick: (trick) => view?.actor.perform(trick),
    catCenter: () => view?.catCenter() ?? { x: innerWidth / 2, y: innerHeight / 2 },
    now,
    visit: (code) => {
      if (isOwnCode(code)) return toast(t('online.ownLink'), '🏠');
      transition(() => goVisit(code));
    },
  };

  const scene = () => view;
  const sheets = new SheetHost(() => ctx);
  const laser = createLaser(ctx, scene);
  const pie = createPie(ctx, scene, () => laser.start());
  const objects = createObjectHandlers(ctx, scene, () => pie.close());

  store.onEvent(createEventFx(ctx, scene));
  store.onDenied((e) => {
    sfx.nope();
    toast(t(`denied.${e.reason}`, { name: store.state.cat?.name ?? '' }), '🙀');
  });
  let ticks = 0;
  store.subscribe((source) => {
    view?.render();
    if (source === 'action') sheets.refresh();
    else if (sheets.kind === 'status' && ++ticks % LIVE_SHEET_EVERY === 0) sheets.refresh();
  });

  function dispatchWithFx(result: ActionResult, origin?: { x: number; y: number }): boolean {
    const before = store.state.cat;
    const ok = store.dispatch(result, origin);
    const after = store.state.cat;
    if (!ok || !before || !after || !view) return ok;
    const deltas = STAT_KEYS.map((k) => [k, Math.round(after[k] - before[k])] as const)
      .filter(([, d]) => Math.abs(d) >= 2)
      .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
      .slice(0, 3);
    const c = view.catCenter();
    deltas.forEach(([k, d], i) =>
      setTimeout(() => floatUp(c.x + (i - 1) * 46, c.y - 90, `${STAT_FX[k]} ${d > 0 ? '+' : ''}${d}`, d > 0 ? 'stat-up' : 'stat-down'), i * 120),
    );
    return ok;
  }

  function claimToday(): void {
    const result = claimDaily(store.state, now());
    if (!result.events.some((e) => e.type === 'denied')) store.dispatch(result);
  }

  function startGame(id: GameId): void {
    inGame = true;
    view?.pause(true);
    openGame(id, ctx, () => {
      inGame = false;
      view?.pause(false);
    });
  }

  function show(mount: () => () => void): void {
    leaveScreen?.();
    sheets.close(true);
    pie.close();
    leaveScreen = mount();
  }

  function goHome(): void {
    show(() => {
      view = new HomeView(ctx, {
        onObject: objects.onObject,
        onArrive: objects.onArrive,
        openPie: pie.open,
        openSocial: pie.openSocial,
        onReset: resetCat,
        isQuiet: () => inGame || sheets.isOpen || pie.isOpen,
      });
      view.mount(root);
      return () => {
        laser.stop();
        view?.destroy();
        view = null;
      };
    });
  }

  function goAdopt(): void {
    show(() => {
      const screen = adoptScreen((choice) => {
        transition(() => {
          store.replace(adopt(store.state, choice, now()));
          goHome();
          claimToday();
        });
        sfx.meow();
        setTimeout(() => confetti(innerWidth / 2, innerHeight / 2), 300);
      });
      root.replaceChildren(screen.el);
      return screen.destroy;
    });
  }

  function goTitle(): void {
    const awayMin = (now() - store.state.lastTick) / 60_000;
    show(() => {
      const screen = titleScreen(store.state.cat, {
        onContinue: () => {
          transition(() => {
            store.replace(tick(store.state, now()).state);
            goHome();
            claimToday();
          });
          sfx.meow();
          if (awayMin > WELCOME_BACK_MIN) setTimeout(() => toast(t('toast.welcomeBack', { name: store.state.cat?.name ?? '' }), '💛'), 700);
        },
        onNew: () => {
          const cat = store.state.cat;
          if (cat && !confirm(t('title.confirmNew', { name: cat.name }))) return;
          if (cat) startOver();
          transition(goAdopt);
          sfx.pop();
        },
      });
      root.replaceChildren(screen.el);
      return screen.destroy;
    });
  }

  function goVisit(code: string): void {
    show(() => {
      const screen = visitScreen(code, {
        onBack: () => transition(goHome),
        canGift: () => {
          const ok = store.state.coins >= 10;
          if (!ok) toast(t('denied.noCoins'), '🙀');
          return ok;
        },
        spendGift: () => void store.dispatch(giveGift(store.state, now())),
        toast,
      });
      root.replaceChildren(screen.el);
      return screen.destroy;
    });
  }

  let lastPublished = '';
  const visible = (): boolean => document.visibilityState === 'visible';

  async function syncOnline(): Promise<void> {
    if (!account() || !store.state.cat || !visible()) return;
    const snap = JSON.stringify(toSnapshot(store.state, now()));
    if (snap !== lastPublished) {
      lastPublished = snap;
      await publish(store.state, now()).catch(() => (lastPublished = ''));
    }
  }

  async function checkInbox(): Promise<void> {
    if (!account() || !store.state.cat || !view || !visible()) return;
    const visits = await fetchInbox().catch(() => []);
    if (!visits.length) return;
    store.dispatch(receiveVisits(store.state, visits, now()));
    await ackInbox(visits[visits.length - 1].id).catch(() => {});
  }

  function startOver(): void {
    clearState();
    store.replace({ ...createInitialState(now()), coins: Math.max(store.state.coins, 30) });
  }

  function resetCat(): void {
    if (!confirm(t('settings.resetConfirm', { name: store.state.cat?.name ?? '' }))) return;
    startOver();
    transition(goAdopt);
  }

  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') pie.close();
    if (!view || inGame || sheets.isOpen || e.metaKey || e.ctrlKey || e.altKey || e.target instanceof HTMLInputElement) return;
    const action = SHORTCUTS[e.key.toLowerCase()];
    if (action === 'pie') pie.open();
    else if (action) ctx.openSheet(action);
  });

  addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && store.state.cat) store.save();
    if (document.visibilityState === 'visible') {
      void syncOnline();
      void checkInbox();
    }
  });

  let today = dayKey(now());
  setInterval(() => {
    if (!store.state.cat || !view) return;
    store.dispatch(tick(store.state, now()), undefined, { silent: inGame, source: 'tick' });
    if (dayKey(now()) !== today) {
      today = dayKey(now());
      claimToday();
    }
  }, TICK_MS);

  setInterval(() => void syncOnline(), PUBLISH_MS);
  setInterval(() => void checkInbox(), INBOX_MS);

  const params = new URLSearchParams(location.search);
  const invite = normalizeCode(params.get('visit') ?? '');
  const ownInvite = !!invite && isOwnCode(invite);
  if (invite) {
    history.replaceState(null, '', location.pathname);
    if (ownInvite) setTimeout(() => toast(t('online.ownLink'), '🏠'), 1200);
    else addFriendCode(invite);
  }
  friendCodes();
  let pendingVisit = ownInvite ? null : invite;
  store.subscribe(() => {
    if (pendingVisit && view && store.state.cat) {
      const code = pendingVisit;
      pendingVisit = null;
      setTimeout(() => ctx.visit(code), 600);
    }
  });
  setTimeout(() => {
    void syncOnline();
    void checkInbox();
  }, 4000);

  document.title = `Meowtchi · ${t('tagline')}`;
  if (store.state.cat) setSex(store.state.cat.sex);
  goTitle();
}
