import type { GameState } from '../game/state';
import { h, reducedMotion } from './dom';
import type { RoomView } from './room';

type Spot = 'home' | 'wander' | 'bed' | 'tree' | 'fishbowl' | 'window' | 'bowl' | 'litter' | 'box' | 'rug';

interface Plan {
  spot: Spot;
  /** How long to stay once there, ms. */
  stay: number;
}

/**
 * The cat's "free will". Picks where to go based on its needs and what's in the
 * room, walks there (CSS transitions on custom properties), and stays a while.
 * Purely visual: the simulation itself lives in game/state.ts.
 */
export class CatActor {
  readonly el: HTMLElement;
  readonly host: HTMLElement;
  readonly bubble: HTMLElement;
  private x = 50;
  private busyUntil = 0;
  private pausedUntil = 0;
  private timer = 0;
  private queue: Plan[] = [];
  private current: Spot = 'home';

  constructor(
    private room: RoomView,
    private getState: () => GameState,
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
    this.queue = [{ spot, stay }];
    this.busyUntil = 0;
    this.think(true);
  }

  /** Hold still, e.g. while the player is interacting. */
  hold(ms: number): void {
    this.pausedUntil = performance.now() + ms;
    this.freeze();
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

  get spot(): Spot {
    return this.current;
  }

  destroy(): void {
    clearInterval(this.timer);
    this.el.remove();
  }

  private think(force = false): void {
    const now = performance.now();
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
    const options: [Spot, number, number][] = [
      ['wander', 4, 4000],
      ['rug', 2, 6000],
    ];
    const has = (s: Spot): boolean => this.room.anchor(s as Parameters<RoomView['anchor']>[0]) !== null;
    if (has('box')) options.push(['box', 6, 12000]);
    if (has('tree') && cat.energy > 35) options.push(['tree', 3, 9000]);
    if (has('fishbowl')) options.push(['fishbowl', 2, 7000]);
    if (has('bed') && cat.energy < 50) options.push(['bed', 3, 9000]);
    options.push(['window', 2, 6000]);
    if (cat.hunger < 45) options.push(['bowl', 3, 3500]);
    const total = options.reduce((s, [, w]) => s + w, 0);
    let roll = Math.random() * total;
    for (const [spot, w, stay] of options) {
      roll -= w;
      if (roll <= 0) return { spot, stay: stay * (0.7 + Math.random() * 0.6) };
    }
    return { spot: 'wander', stay: 4000 };
  }

  private go(spot: Spot, stay: number): void {
    let target: { x: number; lift: number; scale: number } | null = null;
    if (spot === 'wander') target = { x: 22 + Math.random() * 56, lift: 2 + Math.random() * 6, scale: 1 - Math.random() * 0.06 };
    else if (spot === 'home') target = { x: 50, lift: 4, scale: 1 };
    else target = this.room.anchor(spot);
    if (!target) target = { x: 50, lift: 4, scale: 1 };
    const dist = Math.abs(target.x - this.x);
    const walkMs = reducedMotion() ? 0 : Math.min(3200, 300 + dist * 45);
    this.current = spot;
    this.place(target, walkMs);
    this.busyUntil = performance.now() + walkMs + stay;
  }

  private place(t: { x: number; lift: number; scale: number }, ms: number): void {
    const dir = t.x < this.x ? -1 : 1;
    this.el.style.setProperty('--walk', `${ms}ms`);
    this.el.style.setProperty('--x', t.x.toFixed(2));
    this.el.style.setProperty('--lift', t.lift.toFixed(2));
    this.el.style.setProperty('--s', t.scale.toFixed(3));
    this.el.dataset.spot = this.current;
    this.el.dataset.side = t.x > 58 ? 'left' : 'right';
    this.el.style.zIndex = String(t.lift > 14 ? 1 : 3);
    if (ms > 0 && Math.abs(t.x - this.x) > 1) {
      this.el.style.setProperty('--face', String(dir));
      this.el.classList.add('walking');
      window.setTimeout(() => this.el.classList.remove('walking'), ms);
    }
    this.x = t.x;
  }
}
