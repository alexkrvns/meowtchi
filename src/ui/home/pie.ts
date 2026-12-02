import { sfx } from '../../core/audio';
import { t, tk } from '../../core/i18n';
import { INTERACTIONS, INTERACTION_IDS, NEIGHBORS, SOCIALS, SOCIAL_IDS } from '../../game/content';
import { interact, socialize, takePhoto } from '../../game';
import { h } from '../lib/dom';
import { photoFlash } from '../lib/feedback';
import { coinSvg } from '../lib/icons';
import type { Visitor } from '../scene/visitor';
import type { AppCtx, HomeScene } from './context';

interface PieEntry {
  label: string;
  emoji: string;
  price?: number;
  run: (e: MouseEvent) => void;
}

export interface PieMenu {
  open(): void;
  openSocial(visitor: Visitor): void;
  close(): void;
  readonly isOpen: boolean;
}

export function createPie(ctx: AppCtx, scene: () => HomeScene | null, startLaser: () => void): PieMenu {
  let el: HTMLElement | null = null;

  const close = (): void => {
    el?.remove();
    el = null;
  };

  const show = (center: { x: number; y: number }, title: string, list: PieEntry[]): void => {
    close();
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
        h('span', { class: 'pie-label' }, entry.label),
        entry.price ? h('span', { class: 'pie-price', html: `${coinSvg()}${entry.price}` }) : null,
      ),
    );
    el = h(
      'div',
      { class: 'pie', style: { '--cx': `${center.x}px`, '--cy': `${center.y}px` }, onclick: close },
      h('div', { class: 'pie-ring' }, h('div', { class: 'pie-center' }, title), ...items),
    );
    document.body.append(el);
    sfx.pop();
  };

  const open = (): void => {
    const s = scene();
    const cat = ctx.state.cat;
    if (!s || !cat || ctx.state.adventure) return;
    s.actor.hold(8000);
    show(s.catCenter(), cat.name, [
      ...INTERACTION_IDS.filter((id) => id !== 'laser').map((id) => ({
        label: tk(`int.${id}`),
        emoji: INTERACTIONS[id].emoji,
        price: (INTERACTIONS[id] as { price?: number }).price,
        run: (e: MouseEvent) => ctx.dispatch(interact(ctx.state, id, ctx.now()), { x: e.clientX, y: e.clientY }),
      })),
      { label: tk('int.laser'), emoji: '🔴', run: startLaser },
      {
        label: tk('int.photo'),
        emoji: '📸',
        run: () => {
          photoFlash();
          sfx.pop();
          ctx.dispatch(takePhoto(ctx.state, ctx.now()));
        },
      },
      { label: tk('int.tricks'), emoji: '🎪', run: () => ctx.openSheet('tricks') },
    ]);
  };

  const openSocial = (visitor: Visitor): void => {
    show(
      visitor.center(),
      NEIGHBORS[visitor.id].name,
      SOCIAL_IDS.map((id) => ({
        label: t(`social.${id}`),
        emoji: SOCIALS[id].emoji,
        price: SOCIALS[id].price,
        run: (e: MouseEvent) => ctx.dispatch(socialize(ctx.state, id, ctx.now()), { x: e.clientX, y: e.clientY }),
      })),
    );
  };

  return {
    open,
    openSocial,
    close,
    get isOpen() {
      return el !== null;
    },
  };
}
