import { NEIGHBORS, type NeighborId } from '../../game/content';
import { h, reducedMotion } from '../lib/dom';
import { catSvg } from './catSvg';
import type { RoomView } from './room';

export class Visitor {
  readonly el: HTMLElement;
  readonly host: HTMLElement;
  private x = 92;
  private timer = 0;

  constructor(
    room: RoomView,
    readonly id: NeighborId,
    onTap: (visitor: Visitor) => void,
  ) {
    const n = NEIGHBORS[id];
    this.host = h('div', { class: 'cat-host', role: 'button', tabindex: '0', 'aria-label': n.name, html: catSvg({ fur: n.fur, eyes: n.eyes, outfit: { head: null, face: null, neck: null } }, 'happy') });
    this.el = h('div', { class: 'actor visitor', 'data-stage': 'junior' }, h('div', { class: 'actor-shadow' }), this.host, h('span', { class: 'name-tag' }, n.name));
    this.host.addEventListener('click', (e) => {
      e.stopPropagation();
      onTap(this);
    });
    this.host.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onTap(this);
      }
    });
    room.actorLayer.append(this.el);
    this.move(100, 0);
    requestAnimationFrame(() => this.move(70 + Math.random() * 15, 1800));
    this.timer = window.setInterval(() => {
      if (Math.random() < 0.6) this.move(55 + Math.random() * 35, 1600);
    }, 4500);
  }

  center(): { x: number; y: number } {
    const r = this.host.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  react(face: 'excited' | 'grumpy' | 'loving' | 'happy'): void {
    const n = NEIGHBORS[this.id];
    this.host.innerHTML = catSvg({ fur: n.fur, eyes: n.eyes, outfit: { head: null, face: null, neck: null } }, face);
    window.setTimeout(() => {
      this.host.innerHTML = catSvg({ fur: n.fur, eyes: n.eyes, outfit: { head: null, face: null, neck: null } }, 'happy');
    }, 1600);
  }

  destroy(): void {
    clearInterval(this.timer);
    this.move(108, 1400);
    window.setTimeout(() => this.el.remove(), 1400);
  }

  private move(x: number, ms: number): void {
    const walk = reducedMotion() ? 0 : ms;
    this.el.style.setProperty('--walk', `${walk}ms`);
    this.el.style.setProperty('--face', x < this.x ? '-1' : '1');
    this.el.style.setProperty('--x', x.toFixed(1));
    this.el.style.setProperty('--lift', '5');
    this.el.style.setProperty('--s', '0.95');
    if (walk) {
      this.el.classList.add('walking');
      window.setTimeout(() => this.el.classList.remove('walking'), walk);
    }
    this.x = x;
  }
}
