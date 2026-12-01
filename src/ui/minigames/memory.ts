import { sfx } from '../../audio';
import { h, vibrate } from '../dom';
import { loop, type MiniGameFactory } from './types';

const DURATION = 60;
const FACES = ['🐟', '🐭', '🧶', '🥛', '🐾', '🎀', '🌿', '🍤'];

export function shuffle<T>(list: T[], rng: () => number = Math.random): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Classic pairs game with CSS 3D card flips. */
export const memory: MiniGameFactory = (arena, hud, done) => {
  let elapsed = 0;
  let pairs = 0;
  let open: HTMLButtonElement[] = [];
  let locked = true;
  let finished = false;
  let stop: (() => void) | null = null;

  const deck = shuffle([...FACES, ...FACES]);
  const grid = h('div', { class: 'cards' });
  const cards = deck.map((face) => {
    const card = h(
      'button',
      { class: 'card', 'data-face': face, 'aria-label': '?' },
      h('span', { class: 'card-inner' }, h('span', { class: 'card-back' }, '🐾'), h('span', { class: 'card-front' }, face)),
    );
    card.addEventListener('click', () => flip(card));
    grid.append(card);
    return card;
  });
  arena.append(grid);
  hud.set('pairs', `0/${FACES.length}`);

  function flip(card: HTMLButtonElement): void {
    if (locked || finished || card.classList.contains('flipped')) return;
    card.classList.add('flipped');
    card.setAttribute('aria-label', card.dataset.face ?? '');
    sfx.pop();
    open.push(card);
    if (open.length < 2) return;
    const [a, b] = open;
    open = [];
    if (a.dataset.face === b.dataset.face) {
      pairs += 1;
      a.classList.add('matched');
      b.classList.add('matched');
      sfx.coin();
      vibrate(15);
      hud.set('pairs', `${pairs}/${FACES.length}`);
      if (pairs === FACES.length) finish(true);
    } else {
      locked = true;
      setTimeout(() => {
        a.classList.remove('flipped');
        b.classList.remove('flipped');
        a.setAttribute('aria-label', '?');
        b.setAttribute('aria-label', '?');
        locked = false;
      }, 750);
    }
  }

  function finish(won: boolean): void {
    if (finished) return;
    finished = true;
    stop?.();
    const timeBonus = won ? Math.floor((DURATION - elapsed) / 3) : 0;
    done({ score: pairs * 2 + timeBonus, caught: pairs, won });
  }

  return {
    start() {
      // Peek: show all cards for a moment, then hide them.
      cards.forEach((c) => c.classList.add('flipped'));
      setTimeout(() => {
        cards.forEach((c) => c.classList.remove('flipped'));
        locked = false;
        stop = loop((dt) => {
          elapsed += dt;
          hud.progress(1 - elapsed / DURATION);
          if (elapsed >= DURATION) finish(false);
        });
      }, 1200);
    },
    destroy() {
      finished = true;
      stop?.();
    },
  };
};
