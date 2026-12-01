import { sfx } from '../../audio';
import { h, vibrate } from '../dom';
import { floatUp } from '../effects';
import { loop, type MiniGameFactory } from './types';

const DURATION = 25;
type Critter = 'mouse' | 'golden' | 'dog';
const FACE: Record<Critter, string> = { mouse: '🐭', golden: '🐭', dog: '🐶' };

interface Hole {
  el: HTMLButtonElement;
  critter: Critter | null;
  until: number;
}

export const mouseHunt: MiniGameFactory = (arena, hud, done) => {
  let score = 0;
  let caught = 0;
  let elapsed = 0;
  let nextSpawn = 0.4;
  let stop: (() => void) | null = null;
  let finished = false;

  const grid = h('div', { class: 'holes' });
  const holes: Hole[] = Array.from({ length: 9 }, (_, i) => {
    const el = h('button', { class: 'hole', 'aria-label': `hole ${i + 1}` }, h('span', { class: 'critter' }));
    const hole: Hole = { el, critter: null, until: 0 };
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      whack(hole, e.clientX, e.clientY);
    });
    grid.append(el);
    return hole;
  });
  arena.append(grid);
  hud.set('score', 0);

  const show = (hole: Hole, critter: Critter | null): void => {
    hole.critter = critter;
    const span = hole.el.firstElementChild as HTMLElement;
    span.textContent = critter ? FACE[critter] : '';
    hole.el.dataset.critter = critter ?? '';
    hole.el.classList.toggle('up', !!critter);
  };

  function whack(hole: Hole, x: number, y: number): void {
    if (!hole.critter || finished) return;
    const c = hole.critter;
    if (c === 'dog') {
      score = Math.max(0, score - 2);
      sfx.bark();
      vibrate([30, 40, 30]);
      floatUp(x, y, '−2', 'bad');
      arena.classList.remove('shake');
      void arena.offsetWidth;
      arena.classList.add('shake');
    } else {
      const pts = c === 'golden' ? 3 : 1;
      score += pts;
      caught += 1;
      if (c === 'golden') sfx.coin();
      else sfx.squeak();
      vibrate(15);
      floatUp(x, y, `+${pts}`, c === 'golden' ? 'gold' : '');
    }
    hole.el.classList.add('hit');
    setTimeout(() => hole.el.classList.remove('hit'), 200);
    show(hole, null);
    hud.set('score', score);
  }

  const tick = (dt: number): void => {
    elapsed += dt;
    const t = Math.min(1, elapsed / DURATION);
    hud.progress(1 - t);
    for (const hole of holes) if (hole.critter && elapsed > hole.until) show(hole, null);
    nextSpawn -= dt;
    if (nextSpawn <= 0) {
      nextSpawn = 0.85 - 0.45 * t; // speeds up over time
      const free = holes.filter((x) => !x.critter);
      if (free.length) {
        const hole = free[Math.floor(Math.random() * free.length)];
        const r = Math.random();
        show(hole, r < 0.08 ? 'golden' : r < 0.3 ? 'dog' : 'mouse');
        hole.until = elapsed + (1.15 - 0.55 * t);
      }
    }
    if (elapsed >= DURATION) finish();
  };

  function finish(): void {
    if (finished) return;
    finished = true;
    stop?.();
    done({ score, caught });
  }

  return {
    start() {
      stop = loop(tick);
    },
    destroy() {
      finished = true;
      stop?.();
    },
  };
};
