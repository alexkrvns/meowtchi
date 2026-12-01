import type { TrickId } from '../game/content';
import type { GameState } from '../game/state';
import { h, reducedMotion } from './dom';
import type { Anchor, RoomView } from './room';

export type Spot = 'home' | 'wander' | 'zoomies' | Anchor;

interface Plan {
  spot: Spot;
  /** How long to stay once there, ms. */
  stay: number;
}

interface Target {
  x: number;
  lift: number;
  scale: number;
}

/**
 * The cat's "free will". Picks where to go based on its needs and what's in the
 * room, walks there (CSS transitions on custom properties), and stays a while.
 * When it arrives somewhere interesting, `onArrive` lets the simulation react
 * (sunbathing, fish TV, knocking a book off the shelf…).
 */
export class CatActor {
  readonly el: HTMLElement;
  readonly host: HTMLElement;
  readonly bubble: HTMLElement;
  private x = 50;
  private busyUntil = 0;
  private pausedUntil = 0;
  private timer = 0;
  private arriveTimer = 0;
  private queue: Plan[] = [];
  private current: Spot = 'home';
  private chasing = false;

  constructor(
    private room: RoomView,
    private getState: () => GameState,
    private onArrive: (spot: Spot) => void,
  ) {
    this.host = h('div', { class: 'cat-host', tabindex: '0', role: 'button' });
    this.bubble = h('div', { class: 'bubble', 'aria-live': 'polite' });
    this.el = h('div', { class: 'actor' }, h('div', { class: 'actor-shadow' }), this.host, this.bubble);
    room.actorLayer.append(this.el);
    this.place({ x: 50, lift: 4, scale: 1 }, 0);
    this.timer = window.setInterval(() => this.think(), 1000);
  }

  /** Something happened (an event or an action): go somewhere now. */
  request(spot: Spot, stay = 4000): void {
    if (this.chasing) return;
    this.queue = [{ spot, stay }];
    this.busyUntil = 0;
    this.pausedUntil = 0;
    this.think(true);
  }

  /** Hold still, e.g. while the player is interacting. */
  hold(ms: number): void {
    this.pausedUntil = performance.now() + ms;
    this.freeze();
  }

  get spot(): Spot {
    return this.current;
  }

  /** Plays a trick animation. */
  perform(trick: TrickId): void {
    this.hold(2200);
    this.host.classList.remove(...[...this.host.classList].filter((c) => c.startsWith('trick-')));
    void this.host.offsetWidth;
    this.host.classList.add(`trick-${trick}`);
    window.setTimeout(() => this.host.classList.remove(`trick-${trick}`), 1800);
  }

  /** Laser chase: follow a point on the floor. */
  chase(x: number | null): void {
    if (x === null) {
      this.chasing = false;
      this.el.classList.remove('chasing');
      this.busyUntil = performance.now() + 1500;
      return;
    }
    this.chasing = true;
    this.el.classList.add('chasing');
    const tx = Math.max(10, Math.min(90, x));
    if (Math.abs(tx - this.x) < 3) {
      this.el.classList.add('pounce');
      window.setTimeout(() => this.el.classList.remove('pounce'), 400);
      return;
    }
    this.current = 'wander';
    this.place({ x: tx, lift: 4, scale: 1 }, Math.min(700, 150 + Math.abs(tx - this.x) * 12));
  }

  destroy(): void {
    clearInterval(this.timer);
    clearTimeout(this.arriveTimer);
    this.el.remove();
  }

  private think(force = false): void {
    const now = performance.now();
    if (this.chasing) return;
    if (!force && (now < this.busyUntil || now < this.pausedUntil)) return;
    const state = this.getState();
    const cat = state.cat;
    if (!cat) return;
    if (cat.asleep) {
      const bed = this.room.anchor('bed');
      if (this.current !== 'bed' && this.current !== 'rug') this.go(bed ? 'bed' : 'rug', 60_000);
      return;
    }
    const plan = this.queue.shift() ?? this.choose(state);
    this.go(plan.spot, plan.stay);
  }

  private choose(state: GameState): Plan {
    const cat = state.cat!;
    const hour = new Date().getHours();
    const night = hour >= 22 || hour < 6;
    const options: [Spot, number, number][] = [
      ['wander', 4, 4000],
      ['rug', 2, 7000],
      ['window', 2, 7000],
    ];
    const has = (s: Anchor): boolean => this.room.anchor(s) !== null;
    if (has('box')) options.push(['box', 6, 12000]);
    if (has('tree') && cat.energy > 35) options.push(['tree', 3, 9000]);
    if (has('fishbowl')) options.push(['fishbowl', 2, 7000]);
    if (has('bed') && cat.energy < 50) options.push(['bed', 3, 9000]);
    if (has('plant')) options.push(['plant', 1, 4000]);
    if (has('sunbeam')) options.push(['sunbeam', 3, 10000]);
    options.push(['shelf', cat.traits.includes('sassy') || cat.traits.includes('playful') ? 2 : 0.7, 3500]);
    if (cat.energy > 50) options.push(['zoomies', night ? 3 : 0.6, 500]);
    if (cat.hunger < 45) options.push(['bowl', 3, 3500]);
    const total = options.reduce((sum, [, w]) => sum + w, 0);
    let roll = Math.random() * total;
    for (const [spot, w, stay] of options) {
      roll -= w;
      if (roll <= 0) return { spot, stay: stay * (0.7 + Math.random() * 0.6) };
    }
    return { spot: 'wander', stay: 4000 };
  }

  private go(spot: Spot, stay: number): void {
    if (spot === 'zoomies') return this.zoomies();
    let target: Target | null = null;
    if (spot === 'wander') target = { x: 22 + Math.random() * 56, lift: 2 + Math.random() * 6, scale: 1 - Math.random() * 0.06 };
    else if (spot === 'home') target = { x: 50, lift: 4, scale: 1 };
    else target = this.room.anchor(spot);
    if (!target) target = { x: 50, lift: 4, scale: 1 };
    const dist = Math.abs(target.x - this.x);
    const walkMs = reducedMotion() ? 0 : Math.min(3200, 300 + dist * 45);
    this.current = spot;
    this.place(target, walkMs);
    this.busyUntil = performance.now() + walkMs + stay;
    clearTimeout(this.arriveTimer);
    this.arriveTimer = window.setTimeout(() => {
      if (this.current === spot) {
        this.el.dataset.spot = spot;
        this.onArrive(spot);
      }
    }, walkMs + 100);
  }

  /** Sudden burst of energy: dash back and forth across the room. */
  private zoomies(): void {
    const legs = [12, 88, 20, 80, 50];
    this.current = 'wander';
    this.el.classList.add('zooming');
    let delay = 0;
    for (const x of legs) {
      window.setTimeout(() => this.place({ x, lift: 3 + Math.random() * 3, scale: 1 }, 420), delay);
      delay += 460;
    }
    window.setTimeout(() => this.el.classList.remove('zooming'), delay);
    this.busyUntil = performance.now() + delay + 2000;
  }

  /** Stops a walk in progress right where the cat is. */
  private freeze(): void {
    const parent = this.el.parentElement;
    if (!parent || !this.el.classList.contains('walking')) return;
    const x = (parseFloat(getComputedStyle(this.el).left) / parent.clientWidth) * 100;
    this.el.style.setProperty('--walk', '0ms');
    this.el.style.setProperty('--x', x.toFixed(2));
    this.el.classList.remove('walking');
    this.x = x;
  }

  private place(t: Target, ms: number): void {
    const dir = t.x < this.x ? -1 : 1;
    this.el.style.setProperty('--walk', `${ms}ms`);
    this.el.style.setProperty('--x', t.x.toFixed(2));
    this.el.style.setProperty('--lift', t.lift.toFixed(2));
    this.el.style.setProperty('--s', t.scale.toFixed(3));
    this.el.dataset.side = t.x > 58 ? 'left' : 'right';
    this.el.style.zIndex = String(t.lift > 14 ? 1 : 3);
    if (ms > 0 && Math.abs(t.x - this.x) > 1) {
      this.el.dataset.spot = 'moving';
      this.el.style.setProperty('--face', String(dir));
      this.el.classList.add('walking');
      window.setTimeout(() => this.el.classList.remove('walking'), ms);
    }
    this.x = t.x;
  }
}
