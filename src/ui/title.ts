import { stageOf } from '../game/content';
import { FURS, EYE_COLORS, type Cat } from '../game/state';
import { t } from '../i18n';
import { catSvg } from './catSvg';
import { h } from './dom';
import { icon } from './icons';
import { attachLook } from './look';

const FLOATERS = ['🐟', '🧶', '🐾', '💖', '✨', '🐭', '🌸', '⭐', '🥛', '🎀', '🪶', '💎'];

/** The first screen: logo, a cat peeking from below, Continue / New cat. */
export function titleScreen(
  cat: Cat | null,
  actions: { onContinue: () => void; onNew: () => void },
): { el: HTMLElement; destroy(): void } {
  const look = cat ?? {
    fur: FURS[Math.floor(Math.random() * FURS.length)],
    eyes: EYE_COLORS[Math.floor(Math.random() * EYE_COLORS.length)],
    outfit: { head: null, face: null, neck: null },
  };
  const peek = h('div', { class: 'title-cat', html: catSvg(look, 'happy') });
  const letters = 'Meowtchi'.split('').map((ch, i) => h('span', { style: { '--i': String(i) } }, ch));

  const primary = cat
    ? h(
        'button',
        { class: 'title-continue glass', onclick: actions.onContinue },
        h('span', { class: 'avatar', html: catSvg({ ...cat, outfit: { head: null, face: null, neck: null } }, 'happy', { className: 'mini' }) }),
        h(
          'span',
          { class: 'tc-text' },
          h('small', null, t('title.continue')),
          h('strong', null, cat.name),
          h('em', null, `${t(`stage.${stageOf(cat.level)}`)} · ${t('lvl', { level: cat.level })}`),
        ),
        h('span', { class: 'tc-go', html: icon('chevron') }),
      )
    : h('button', { class: 'btn primary big', html: `${icon('paw')}<span>${t('title.create')}</span>`, onclick: actions.onNew });

  const el = h(
    'section',
    { class: 'title' },
    h(
      'div',
      { class: 'floaters', 'aria-hidden': 'true' },
      ...Array.from({ length: 18 }, (_, i) =>
        h('i', { style: { left: `${(i * 53) % 100}%`, '--d': `${(i * 1.7) % 12}s`, '--s': `${0.7 + ((i * 7) % 6) / 10}`, '--dur': `${14 + ((i * 5) % 10)}s` } }, FLOATERS[i % FLOATERS.length]),
      ),
    ),
    h(
      'div',
      { class: 'title-main' },
      h('span', { class: 'logo big', html: icon('paw') }),
      h('h1', { class: 'title-logo' }, ...letters),
      h('p', null, t('title.tagline')),
      h('div', { class: 'title-actions' }, primary, cat ? h('button', { class: 'btn soft', html: `${icon('sparkles')}<span>${t('title.new')}</span>`, onclick: actions.onNew }) : null),
      h('small', { class: 'title-hint' }, t('title.hint')),
    ),
    peek,
    h('footer', { class: 'title-foot' }, t('madeBy'), ' ', h('a', { href: 'https://github.com/alexkrvns', target: '_blank', rel: 'noopener' }, '@alexkrvns')),
  );

  const onKey = (e: KeyboardEvent): void => {
    if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement)) (cat ? actions.onContinue : actions.onNew)();
  };
  addEventListener('keydown', onKey);
  const detach = attachLook(peek);
  return {
    el,
    destroy() {
      removeEventListener('keydown', onKey);
      detach();
    },
  };
}
