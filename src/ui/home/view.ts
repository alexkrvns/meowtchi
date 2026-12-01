import { isMuted, setMuted, sfx } from '../../core/audio';
import { randomThought, t } from '../../core/i18n';
import { stageOf, type ItemId } from '../../game/content';
import { moodLevel, moodOf, moodScore, pet, xpToNext, type Cat } from '../../game';
import { h } from '../lib/dom';
import { centerOf, floatUp } from '../lib/effects';
import { coinSvg, icon, type IconName } from '../lib/icons';
import { attachLook } from '../lib/look';
import { CatActor, type Spot } from '../scene/actor';
import { catSvg, type Face } from '../scene/catSvg';
import { createRoom, type RoomObject, type RoomView } from '../scene/room';
import type { AppCtx, HomeScene, Reaction, SheetKind } from './context';
import { MOOD_COLOR, bondBar, gemSvg, moodMeter, moodletChips, needBars, needRings, skillList, wishCards } from './panels';

const PET_DISTANCE = 140;
const TAP_SLOP = 24;

export interface HomeHandlers {
  onObject(act: RoomObject, e: MouseEvent): void;
  onArrive(spot: Spot): void;
  openPie(): void;
  onReset(): void;
  isQuiet(): boolean;
}

const plain = (cat: Cat, head: ItemId | null = null): Cat => ({ ...cat, outfit: { head, face: null, neck: null } });

export class HomeView implements HomeScene {
  readonly room: RoomView;
  readonly actor: CatActor;
  private readonly el: HTMLElement;
  private readonly hud: { mood: HTMLElement; level: HTMLElement; coins: HTMLElement; avatar: HTMLElement };
  private readonly sidebar: HTMLElement;
  private readonly strip: HTMLElement;
  private readonly wishLayer: HTMLElement;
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
    };
    this.wishLayer = h('button', { class: 'wish-layer', 'aria-label': t('wishes'), onclick: () => ctx.openSheet('status') });
    this.sidebar = h('aside', { class: 'sidebar' });
    this.strip = h('button', { class: 'strip glass', 'aria-label': t('needs'), onclick: () => ctx.openSheet('status') });
    this.el = h(
      'main',
      { class: 'app' },
      this.renderHud(),
      h('div', { class: 'stage-wrap' }, h('div', { class: 'room-wrap' }, this.room.el, this.wishLayer), this.strip, this.renderDock()),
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
    document.documentElement.style.setProperty('--mood', MOOD_COLOR[level]);
    this.hud.mood.replaceChildren(moodMeter(state, now));
    this.hud.level.style.setProperty('--xp', String(cat.xp / xpToNext(cat.level)));
    this.hud.level.querySelector('strong')!.textContent = String(cat.level);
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
    const panel = (title: string | null, ...children: HTMLElement[]): HTMLElement =>
      h('section', { class: 'panel glass' }, title ? h('h3', { class: 'panel-title' }, title) : null, ...children);
    this.sidebar.replaceChildren(
      panel(null, moodMeter(state, now), moodletChips(state, now)),
      panel(t('needs'), needBars(state)),
      panel(t('wishes'), wishCards(state, now)),
      panel(t('bond'), bondBar(state), h('div', { class: 'spacer' }), skillList(state)),
    );
    this.strip.replaceChildren(
      h('span', { class: 'strip-gem', style: { '--mood': MOOD_COLOR[level] }, html: gemSvg() }),
      needRings(state),
      h('span', { class: 'strip-more', html: icon('chevron') }),
    );
    this.wishLayer.replaceChildren(wishCards(state, now, true));
  }

  destroy(): void {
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
        this.hud.level,
        sound,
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
      button('bag', t('action.shop'), 'shop', 'tone-violet'),
      button('grid', t('action.more'), 'more', 'tone-gold'),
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
    host.addEventListener('pointerdown', () => {
      down = true;
      moved = 0;
    });
    host.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch' && !down) return;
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
    host.addEventListener('pointerup', () => {
      if (down && moved < TAP_SLOP) this.handlers.openPie();
      down = false;
    });
    host.addEventListener('pointerleave', () => {
      last = null;
      dist = 0;
    });
    host.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.handlers.openPie();
      }
    });
  }
}
