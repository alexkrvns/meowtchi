import { isMuted, setMuted, sfx } from '../../core/audio';
import { randomThought, t } from '../../core/i18n';
import { ADVENTURES, stageOf, type ItemId } from '../../game/content';
import { moodLevel, moodOf, moodScore, moodletsOf, pet, xpToNext, type Cat } from '../../game';
import { h, patch } from '../lib/dom';
import { centerOf, floatUp } from '../lib/effects';
import { coinSvg, icon, type IconName } from '../lib/icons';
import { attachLook } from '../lib/look';
import { CatActor, type Spot } from '../scene/actor';
import { catSvg, type Face } from '../scene/catSvg';
import { createRoom, type RoomObject, type RoomView } from '../scene/room';
import { Visitor } from '../scene/visitor';
import type { AppCtx, HomeScene, Reaction, SheetKind } from './context';
import { MOOD_COLOR, bondBar, gemSvg, moodMeter, moodletChips, needBars, needRings, skillList, wishCards } from './panels';

const PET_DISTANCE = 140;
const TAP_SLOP = 24;

export interface HomeHandlers {
  onObject(act: RoomObject, e: MouseEvent): void;
  onArrive(spot: Spot): void;
  openPie(): void;
  openSocial(visitor: Visitor): void;
  onReset(): void;
  isQuiet(): boolean;
}

const plain = (cat: Cat, head: ItemId | null = null): Cat => ({ ...cat, outfit: { head, face: null, neck: null } });

export class HomeView implements HomeScene {
  readonly room: RoomView;
  readonly actor: CatActor;
  private readonly el: HTMLElement;
  private readonly hud: { mood: HTMLElement; level: HTMLElement; coins: HTMLElement; avatar: HTMLElement; points: HTMLElement };
  private readonly awayCard: HTMLElement;
  visitor: Visitor | null = null;
  private readonly sidebar: HTMLElement;
  private readonly strip: HTMLElement;
  private readonly wishLayer: HTMLElement;
  private readonly slots: Record<'moodMeter' | 'moodlets' | 'needs' | 'wishes' | 'bond' | 'skills' | 'rings', HTMLElement>;
  private readonly gem: HTMLElement;
  private readonly cleanups: (() => void)[] = [];
  private reaction: { face: Face; until: number } | null = null;
  private catKey = '';
  private portraitKey = '';
  private lastMood = '';
  private shownCoins: number;
  private paused = false;

  constructor(
    private readonly ctx: AppCtx,
    private readonly handlers: HomeHandlers,
  ) {
    const state = ctx.state;
    const cat = state.cat!;
    this.shownCoins = state.coins;
    this.room = createRoom(handlers.onObject);
    this.actor = new CatActor(this.room, () => ctx.state, handlers.onArrive);
    this.actor.host.setAttribute('aria-label', t('petHint', { name: cat.name }));
    this.attachPetting(this.actor.host);
    this.cleanups.push(attachLook(this.actor.host));

    this.hud = {
      mood: h('div', { class: 'hud-mood' }),
      level: h('div', { class: 'level-ring glass', title: t('level') }, h('strong', null, '1')),
      coins: h('strong', null, String(state.coins)),
      avatar: h('span', { class: 'avatar' }),
      points: h('strong', null, '0'),
    };
    this.awayCard = h('div', { class: 'away-card glass' });
    this.wishLayer = h('button', { class: 'wish-layer', 'aria-label': t('wishes'), onclick: () => ctx.openSheet('status') });
    this.slots = {
      moodMeter: h('div'),
      moodlets: h('div'),
      needs: needBars(state),
      wishes: h('div'),
      bond: h('div'),
      skills: h('div'),
      rings: needRings(state),
    };
    const panel = (title: string | null, ...children: HTMLElement[]): HTMLElement =>
      h('section', { class: 'panel glass' }, title ? h('h3', { class: 'panel-title' }, title) : null, ...children);
    this.sidebar = h(
      'aside',
      { class: 'sidebar' },
      panel(null, this.slots.moodMeter, this.slots.moodlets),
      panel(t('needs'), this.slots.needs),
      panel(t('wishes'), this.slots.wishes),
      panel(t('bond'), this.slots.bond, h('div', { class: 'spacer' }), this.slots.skills),
    );
    this.gem = h('span', { class: 'strip-gem', html: gemSvg() });
    this.strip = h(
      'button',
      { class: 'strip glass', 'aria-label': t('needs'), onclick: () => ctx.openSheet('status') },
      this.gem,
      this.slots.rings,
      h('span', { class: 'strip-more', html: icon('chevron') }),
    );
    this.el = h(
      'main',
      { class: 'app' },
      this.renderHud(),
      h('div', { class: 'stage-wrap' }, h('div', { class: 'room-wrap' }, this.room.el, this.wishLayer, this.awayCard), this.strip, this.renderDock()),
      this.sidebar,
    );

    const thoughts = window.setInterval(() => {
      if (!this.paused && !handlers.isQuiet() && Math.random() < 0.55) this.showThought();
    }, 9000);
    const firstThought = window.setTimeout(() => this.showThought(), 1200);
    this.cleanups.push(() => clearInterval(thoughts), () => clearTimeout(firstThought));
  }

  mount(root: HTMLElement): void {
    root.replaceChildren(this.el);
    this.render();
  }

  pause(paused: boolean): void {
    this.paused = paused;
    if (!paused) {
      this.catKey = '';
      this.render();
    }
  }

  isBusy(): boolean {
    return this.paused;
  }

  catCenter(): { x: number; y: number } {
    return centerOf(this.actor.host);
  }

  react(face: Reaction, ms: number): void {
    this.reaction = { face, until: performance.now() + ms };
    this.renderCat();
    setTimeout(() => this.renderCat(), ms + 20);
  }

  render(): void {
    const state = this.ctx.state;
    const cat = state.cat;
    if (this.paused || !cat) return;
    const now = this.ctx.now();
    this.renderCat();
    const mood = moodOf(cat);
    if (mood !== this.lastMood) {
      if (this.lastMood) this.showThought();
      this.lastMood = mood;
    }
    const level = moodLevel(moodScore(state, now));
    const moodColor = MOOD_COLOR[level];
    document.documentElement.style.setProperty('--mood', moodColor);
    this.gem.style.setProperty('--mood', moodColor);
    patch(this.hud.mood, `${cat.name}|${level}`, () => moodMeter(state, now));
    patch(this.slots.moodMeter, `${cat.name}|${level}`, () => moodMeter(state, now));
    this.hud.level.style.setProperty('--xp', String(cat.xp / xpToNext(cat.level)));
    this.hud.level.querySelector('strong')!.textContent = String(cat.level);
    this.hud.points.textContent = String(Math.floor(state.points));
    this.renderAway(now);
    this.syncVisitor();
    if (this.shownCoins !== state.coins) this.animateCoins(state.coins);
    this.actor.el.dataset.stage = stageOf(cat.level);
    this.room.update({
      wallpaper: state.room.wallpaper,
      furniture: state.room.furniture,
      asleep: cat.asleep,
      litter: state.room.litter,
      puddle: state.room.puddle,
      box: state.room.boxUntil > now,
    });
    const portraitKey = `${cat.fur}|${cat.eyes}|${cat.outfit.head}`;
    if (portraitKey !== this.portraitKey) {
      this.portraitKey = portraitKey;
      this.room.setPortrait(catSvg(plain(cat, cat.outfit.head), 'happy', { className: 'mini' }));
      this.hud.avatar.innerHTML = catSvg(plain(cat), 'happy', { className: 'mini' });
    }
    for (const container of [this.slots.needs, this.slots.rings]) {
      container.querySelectorAll<HTMLElement>('[data-stat]').forEach((el) => {
        const v = Math.round(cat[el.dataset.stat as keyof typeof cat] as number);
        el.style.setProperty('--v', String(v));
        el.classList.toggle('low', v < 25);
        el.setAttribute('aria-valuenow', String(v));
      });
    }
    const minute = (until: number | null): number => (until ? Math.ceil((until - now) / 60_000) : 0);
    const moodletKey = moodletsOf(state, now).map((m) => `${m.id}:${minute(m.until)}`).join(',');
    patch(this.slots.moodlets, moodletKey, () => moodletChips(state, now));
    const wishKey = state.wishes.map((w) => `${w.id}:${Math.floor((w.until - now) / 120_000)}`).join(',');
    patch(this.slots.wishes, wishKey, () => wishCards(state, now));
    patch(this.wishLayer, state.wishes.map((w) => w.id).join(','), () => wishCards(state, now, true));
    patch(this.slots.bond, String(Math.round(cat.bond)), () => bondBar(state));
    patch(this.slots.skills, Object.values(cat.skills).join(','), () => skillList(state));
  }

  private renderAway(now: number): void {
    const trip = this.ctx.state.adventure;
    this.room.el.classList.toggle('cat-away', !!trip);
    this.actor.el.hidden = !!trip;
    if (!trip) return;
    const a = ADVENTURES[trip.id];
    const left = Math.max(0, trip.endsAt - now);
    const mm = Math.floor(left / 60_000);
    const ss = Math.floor((left % 60_000) / 1000);
    const pct = 1 - left / (trip.endsAt - trip.startedAt);
    patch(this.awayCard, trip.id, () => [
      h('span', { class: 'away-emoji' }, a.emoji),
      h('span', { class: 'away-text' }, h('strong', null, t('adv.away', { name: this.ctx.state.cat!.name, place: t(`adv.${trip.id}`).toLowerCase() })), h('small', { class: 'away-time' })),
      h('span', { class: 'away-bar' }, h('span')),
    ]);
    const time = this.awayCard.querySelector('.away-time');
    if (time) time.textContent = t('adv.back', { time: `${mm}:${String(ss).padStart(2, '0')}` });
    (this.awayCard.querySelector('.away-bar span') as HTMLElement | null)?.style.setProperty('width', `${(pct * 100).toFixed(1)}%`);
  }

  private syncVisitor(): void {
    const want = this.ctx.state.visitor?.id ?? null;
    if (this.visitor && this.visitor.id !== want) {
      this.visitor.destroy();
      this.visitor = null;
    }
    if (want && !this.visitor) this.visitor = new Visitor(this.room, want, (v) => this.handlers.openSocial(v));
  }

  destroy(): void {
    this.visitor?.destroy();
    for (const fn of this.cleanups) fn();
    this.actor.destroy();
    this.room.destroy();
  }

  private currentFace(): Face {
    const cat = this.ctx.state.cat;
    if (!cat) return 'content';
    if (this.reaction && performance.now() < this.reaction.until) return this.reaction.face;
    this.reaction = null;
    return moodOf(cat);
  }

  private renderCat(): void {
    const cat = this.ctx.state.cat;
    if (!cat) return;
    const face = this.currentFace();
    const dirt = cat.hygiene < 40 ? (40 - cat.hygiene) / 30 : 0;
    const key = [cat.fur, cat.eyes, cat.outfit.head, cat.outfit.face, cat.outfit.neck, face, dirt.toFixed(1)].join('|');
    if (key === this.catKey) return;
    this.catKey = key;
    this.actor.host.innerHTML = catSvg(cat, face, { dirt });
    this.actor.el.dataset.face = face;
  }

  private showThought(): void {
    const cat = this.ctx.state.cat;
    if (!cat) return;
    const bubble = this.actor.bubble;
    bubble.textContent = randomThought(moodOf(cat), cat.traits);
    bubble.classList.remove('show');
    void bubble.offsetWidth;
    bubble.classList.add('show');
  }

  private animateCoins(target: number): void {
    const el = this.hud.coins;
    const from = this.shownCoins;
    this.shownCoins = target;
    const start = performance.now();
    const step = (time: number): void => {
      const k = Math.min(1, (time - start) / 600);
      el.textContent = String(Math.round(from + (target - from) * (1 - (1 - k) ** 3)));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    const pill = el.parentElement;
    pill?.classList.remove('bump');
    void pill?.offsetWidth;
    pill?.classList.add('bump');
  }

  private renderHud(): HTMLElement {
    const sound = h('button', { class: 'icon-btn glass', 'aria-label': t('settings.sound') });
    const paintSound = (): void => {
      sound.innerHTML = icon(isMuted() ? 'soundOff' : 'soundOn');
      sound.title = isMuted() ? t('settings.sound.off') : t('settings.sound.on');
    };
    paintSound();
    sound.addEventListener('click', () => {
      setMuted(!isMuted());
      paintSound();
      sfx.pop();
    });
    const reset = h('button', { class: 'icon-btn glass', 'aria-label': t('settings.reset'), title: t('settings.reset'), html: icon('reset'), onclick: this.handlers.onReset });
    return h(
      'header',
      { class: 'hud' },
      h('button', { class: 'hud-cat glass', onclick: () => this.ctx.openSheet(innerWidth >= 1024 ? 'profile' : 'status') }, this.hud.avatar, this.hud.mood),
      h(
        'div',
        { class: 'hud-right' },
        h('div', { class: 'coins glass', title: t('coins') }, h('span', { class: 'coin-wrap', html: coinSvg() }), this.hud.coins),
        h('button', { class: 'coins points glass', title: t('points'), onclick: () => this.ctx.openSheet('goals') }, h('span', null, '🌟'), this.hud.points),
        this.hud.level,
        sound,
        h('button', { class: 'icon-btn glass', 'aria-label': t('more.title'), title: t('more.title'), html: icon('grid'), onclick: () => this.ctx.openSheet('more') }),
        reset,
      ),
    );
  }

  private renderDock(): HTMLElement {
    const button = (ico: IconName, label: string, kind: SheetKind, cls: string): HTMLElement =>
      h(
        'button',
        { class: `dock-btn ${cls}`, onclick: () => this.ctx.openSheet(kind) },
        h('span', { class: 'dock-ico', html: icon(ico) }),
        h('span', { class: 'dock-label' }, label),
      );
    return h(
      'nav',
      { class: 'dock glass', 'aria-label': 'Actions' },
      button('bowl', t('action.feed'), 'food', 'tone-coral'),
      button('sparkles', t('action.care'), 'care', 'tone-sky'),
      button('yarn', t('action.play'), 'play', 'play-btn'),
      button('star', t('action.goals'), 'goals', 'tone-gold'),
      button('bag', t('action.shop'), 'shop', 'tone-violet'),
    );
  }

  private attachPetting(host: HTMLElement): void {
    let dist = 0;
    let down = false;
    let moved = 0;
    let last: { x: number; y: number } | null = null;
    let lastPet = 0;
    const doPet = (x: number, y: number): void => {
      if (performance.now() - lastPet < 280) return;
      lastPet = performance.now();
      this.actor.hold(3000);
      const ok = this.ctx.dispatch(pet(this.ctx.state, this.ctx.now()));
      if (ok && this.reaction?.face !== 'hiss') floatUp(x, y - 10, Math.random() < 0.5 ? '💗' : '💕', 'heart');
    };
    host.addEventListener('pointerdown', (e) => {
      down = true;
      moved = 0;
      dist = 0;
      last = { x: e.clientX, y: e.clientY };
      host.setPointerCapture(e.pointerId);
      host.classList.add('petting');
    });
    host.addEventListener('pointermove', (e) => {
      if (!down) return;
      if (last) {
        const d = Math.hypot(e.clientX - last.x, e.clientY - last.y);
        dist += d;
        if (down) moved += d;
      }
      last = { x: e.clientX, y: e.clientY };
      if (dist > PET_DISTANCE) {
        dist = 0;
        doPet(e.clientX, e.clientY);
      }
    });
    const release = (open: boolean): void => {
      if (down && open && moved < TAP_SLOP) this.handlers.openPie();
      down = false;
      last = null;
      dist = 0;
      host.classList.remove('petting');
    };
    host.addEventListener('pointerup', () => release(true));
    host.addEventListener('pointercancel', () => release(false));
    host.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.handlers.openPie();
      }
    });
  }
}
