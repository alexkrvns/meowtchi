import { sfx } from '../../core/audio';
import { tk } from '../../core/i18n';
import { INTERACTIONS, INTERACTION_IDS } from '../../game/content';
import { interact, takePhoto } from '../../game';
import { h } from '../lib/dom';
import { photoFlash } from '../lib/feedback';
import { coinSvg } from '../lib/icons';
import type { AppCtx, HomeScene } from './context';

interface PieEntry {
  id: string;
  emoji: string;
  price?: number;
  run: (e: MouseEvent) => void;
}

export interface PieMenu {
  open(): void;
  close(): void;
  readonly isOpen: boolean;
}

export function createPie(ctx: AppCtx, scene: () => HomeScene | null, startLaser: () => void): PieMenu {
  let el: HTMLElement | null = null;

  const entries = (): PieEntry[] => [
    ...INTERACTION_IDS.filter((id) => id !== 'laser').map((id) => ({
      id,
      emoji: INTERACTIONS[id].emoji,
      price: (INTERACTIONS[id] as { price?: number }).price,
      run: (e: MouseEvent) => ctx.dispatch(interact(ctx.state, id, ctx.now()), { x: e.clientX, y: e.clientY }),
    })),
    { id: 'laser', emoji: '🔴', run: startLaser },
    {
      id: 'photo',
      emoji: '📸',
      run: () => {
        photoFlash();
        sfx.pop();
        ctx.dispatch(takePhoto(ctx.state, ctx.now()));
      },
    },
    { id: 'tricks', emoji: '🎪', run: () => ctx.openSheet('tricks') },
  ];

  const close = (): void => {
    el?.remove();
    el = null;
  };

  const open = (): void => {
    const s = scene();
    const cat = ctx.state.cat;
    if (!s || !cat) return;
    close();
    s.actor.hold(8000);
    const c = s.catCenter();
    const list = entries();
    const items = list.map((entry, i) =>
      h(
        'button',
        {
          class: 'pie-item',
          style: { '--i': String(i), '--n': String(list.length) },
          onclick: (e: MouseEvent) => {
            e.stopPropagation();
            close();
            entry.run(e);
          },
        },
        h('span', { class: 'pie-emoji' }, entry.emoji),
        h('span', { class: 'pie-label' }, tk(`int.${entry.id}`)),
        entry.price ? h('span', { class: 'pie-price', html: `${coinSvg()}${entry.price}` }) : null,
      ),
    );
    el = h(
      'div',
      { class: 'pie', style: { '--cx': `${c.x}px`, '--cy': `${c.y}px` }, onclick: close },
      h('div', { class: 'pie-ring' }, h('div', { class: 'pie-center' }, cat.name), ...items),
    );
    document.body.append(el);
    sfx.pop();
  };

  return {
    open,
    close,
    get isOpen() {
      return el !== null;
    },
  };
}
