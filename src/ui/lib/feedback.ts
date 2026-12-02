import { t, tk } from '../../core/i18n';
import { TREASURES, type TreasureId } from '../../game/content';
import { h } from './dom';

let toastHost: HTMLElement | null = null;

const host = (): HTMLElement => {
  if (!toastHost) {
    toastHost = h('div', { class: 'toasts', role: 'status', 'aria-live': 'polite' });
    document.body.append(toastHost);
  }
  return toastHost;
};

const transient = (el: HTMLElement, ms: number, outMs = 400): void => {
  document.body.append(el);
  setTimeout(() => {
    el.classList.add('out');
    setTimeout(() => el.remove(), outMs);
  }, ms);
};

let lastToast = { text: '', at: 0 };

export function toast(text: string, ico = '🐾'): void {
  const now = performance.now();
  if (text === lastToast.text && now - lastToast.at < 2500) return;
  lastToast = { text, at: now };
  const list = host();
  const el = h('div', { class: 'toast' }, h('span', { class: 'toast-ico' }, ico), h('span', null, text));
  list.append(el);
  while (list.children.length > 3) list.firstElementChild?.remove();
  setTimeout(() => {
    el.classList.add('out');
    el.addEventListener('animationend', () => el.remove());
  }, 3400);
}

export function banner(kicker: string, title: string, emoji: string): void {
  transient(
    h('div', { class: 'banner' }, h('div', { class: 'banner-card' }, h('span', { class: 'banner-emoji' }, emoji), h('small', null, kicker), h('strong', null, title))),
    2200,
  );
}

export function treasureCard(id: TreasureId): void {
  const tr = TREASURES[id];
  transient(
    h(
      'div',
      { class: `treasure-pop r-${tr.rarity}` },
      h(
        'div',
        { class: 'treasure-card' },
        h('span', { class: 'treasure-rays' }),
        h('span', { class: 'treasure-emoji' }, tr.emoji),
        h('small', null, t(`rarity.${tr.rarity}`)),
        h('strong', null, tk(`tr.${id}`)),
        h('span', null, t(`set.${tr.set}`)),
      ),
    ),
    2400,
  );
}

export function photoFlash(): void {
  const el = h('div', { class: 'flash' });
  document.body.append(el);
  setTimeout(() => el.remove(), 700);
}

export function scratchMarks(): void {
  const el = h('div', { class: 'scratch', html: '<svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M20 10 L42 90 M38 6 L58 88 M56 8 L74 86"/></svg>' });
  document.body.append(el);
  setTimeout(() => el.remove(), 1200);
}
