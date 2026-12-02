import { sfx } from '../../core/audio';
import { t } from '../../core/i18n';
import { ApiError, fetchRoom, sendVisit, type GuestbookEntry, type RoomData } from '../../core/online';
import type { EyeColor, Fur } from '../../game';
import type { ItemId, Slot } from '../../game/content';
import { h } from '../lib/dom';
import { burst, floatUp } from '../lib/effects';
import { icon } from '../lib/icons';
import { attachLook } from '../lib/look';
import { catSvg, type Face } from '../scene/catSvg';
import { createRoom } from '../scene/room';

export interface VisitHooks {
  onBack(): void;
  canGift(): boolean;
  spendGift(): void;
  toast(text: string, icon?: string): void;
}

const MOOD_FACE: Record<string, Face> = { sleeping: 'sleeping', grumpy: 'grumpy', sad: 'sad', hungry: 'hungry', tired: 'tired', excited: 'excited', loving: 'loving' };

export function visitScreen(code: string, hooks: VisitHooks): { el: HTMLElement; destroy(): void } {
  const stage = h('div', { class: 'visit-stage' }, h('p', { class: 'visit-loading' }, t('visit.loading')));
  const title = h('h2', null, '…');
  const book = h('div', { class: 'guestbook' });
  const actions = h('div', { class: 'visit-actions' });
  const el = h(
    'section',
    { class: 'visit' },
    h(
      'header',
      { class: 'visit-top' },
      h('button', { class: 'btn soft small', html: `${icon('chevron')}<span>${t('visit.back')}</span>`, onclick: hooks.onBack }),
      h('div', { class: 'visit-title' }, title, h('small', { class: 'kicker' }, code)),
    ),
    stage,
    actions,
    h('section', { class: 'guestbook-wrap glass' }, h('h4', null, t('visit.guestbook')), book),
  );
  const cleanups: (() => void)[] = [];

  const renderBook = (entries: GuestbookEntry[]): void => {
    if (!entries.length) {
      book.replaceChildren(h('p', { class: 'muted small' }, t('visit.noGuests')));
      return;
    }
    const fmt = new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short' });
    book.replaceChildren(
      ...entries.map((e) =>
        h(
          'div',
          { class: 'gb-entry' },
          h('span', { class: 'gb-face', html: catSvg({ fur: e.guestCat.fur as Fur, eyes: e.guestCat.eyes as EyeColor, outfit: { head: null, face: null, neck: null } }, 'happy', { className: 'mini' }) }),
          h('span', { class: 'gb-text' }, h('strong', null, e.guestName), h('span', null, e.message ?? t(`guest.${e.action}`)), h('time', null, fmt.format(e.createdAt))),
        ),
      ),
    );
  };

  const send = async (action: 'pet' | 'gift' | 'note', name: string, message?: string): Promise<void> => {
    try {
      await sendVisit(code, action, message);
      if (action === 'gift') hooks.spendGift();
      sfx.coin();
      hooks.toast(t(`visit.sent.${action}`, { name }), action === 'gift' ? '🎁' : action === 'note' ? '✍️' : '💗');
      const room = await fetchRoom(code);
      renderBook(room.guestbook);
    } catch (err) {
      sfx.nope();
      hooks.toast(err instanceof ApiError && err.status === 429 ? t('visit.slow') : err instanceof ApiError && err.status === 400 ? t('visit.yours') : err instanceof ApiError && err.status === 409 ? t('visit.needCat') : t('online.offline'), '🙀');
    }
  };

  const mount = (data: RoomData): void => {
    const snap = data.snapshot;
    title.textContent = t('visit.title', { name: snap.name });
    const room = createRoom(() => {});
    cleanups.push(() => room.destroy());
    room.update({ wallpaper: snap.room.wallpaper as ItemId, furniture: snap.room.furniture as ItemId[], asleep: snap.mood === 'sleeping', litter: 0, puddle: false, box: false });
    const look = { fur: snap.fur as Fur, eyes: snap.eyes as EyeColor, outfit: snap.outfit as Record<Slot, ItemId | null> };
    room.setPortrait(catSvg({ ...look, outfit: { head: look.outfit.head, face: null, neck: null } }, 'happy', { className: 'mini' }));
    const face = MOOD_FACE[snap.mood] ?? 'happy';
    const host = h('div', { class: 'cat-host', html: catSvg(look, face) });
    const actor = h('div', { class: 'actor', 'data-stage': snap.stage, style: { '--x': '50', '--lift': '4' } }, h('div', { class: 'actor-shadow' }), host, h('span', { class: 'name-tag' }, snap.name));
    room.actorLayer.append(actor);
    cleanups.push(attachLook(host));
    let strokes = 0;
    let petSent = false;
    let last: { x: number; y: number } | null = null;
    let dist = 0;
    host.addEventListener('pointerdown', (e) => {
      last = { x: e.clientX, y: e.clientY };
      host.setPointerCapture(e.pointerId);
    });
    host.addEventListener('pointermove', (e) => {
      if (!last) return;
      dist += Math.hypot(e.clientX - last.x, e.clientY - last.y);
      last = { x: e.clientX, y: e.clientY };
      if (dist > 140) {
        dist = 0;
        strokes++;
        sfx.purr();
        floatUp(e.clientX, e.clientY - 10, '💗', 'heart');
        host.innerHTML = catSvg(look, 'purr');
        setTimeout(() => (host.innerHTML = catSvg(look, face)), 900);
        if (strokes >= 3 && !petSent) {
          petSent = true;
          void send('pet', snap.name);
        }
      }
    });
    host.addEventListener('pointerup', () => (last = null));
    stage.replaceChildren(room.el);
    actions.replaceChildren(
      h('button', { class: 'btn soft', html: `💗 <span>${t('visit.pet')}</span>`, onclick: () => { burst(innerWidth / 2, innerHeight / 2, ['💗', '💕'], 5); void send('pet', snap.name); } }),
      h('button', { class: 'btn primary', html: `🎁 <span>${t('visit.gift')}</span>`, onclick: () => { if (hooks.canGift()) void send('gift', snap.name); } }),
      h('button', {
        class: 'btn soft',
        html: `✍️ <span>${t('visit.note')}</span>`,
        onclick: () => {
          const message = prompt(t('visit.notePrompt', { name: snap.name }))?.trim();
          if (message) void send('note', snap.name, message.slice(0, 140));
        },
      }),
    );
    renderBook(data.guestbook);
  };

  fetchRoom(code)
    .then(mount)
    .catch((err) => {
      stage.replaceChildren(h('p', { class: 'visit-loading' }, err instanceof ApiError && err.status === 404 ? t('online.notFound') : t('online.offline')));
    });

  return {
    el,
    destroy: () => cleanups.forEach((fn) => fn()),
  };
}
