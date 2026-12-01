import { sfx } from '../../core/audio';
import { t } from '../../core/i18n';
import type { ActivityId } from '../../game/content';
import { cleanLitter, doActivity, interact, toggleSleep } from '../../game';
import { burst } from '../lib/effects';
import type { Spot } from '../scene/actor';
import type { RoomObject } from '../scene/room';
import type { AppCtx, HomeScene } from './context';

const FORTUNES = [
  'A great nap is in your future.',
  'Someone will drop a snack today.',
  'Beware of cucumbers.',
  'A box will bring you joy.',
  'Your human is secretly a servant. Act accordingly.',
  'The red dot cannot be caught. Try anyway.',
  'Knock it off the table. Trust the process.',
];

const OBJECT_SPOT: Partial<Record<RoomObject, Spot>> = {
  window: 'window',
  fishbowl: 'fishbowl',
  tree: 'tree',
  rug: 'rug',
  plant: 'plant',
  shelf: 'shelf',
  bed: 'bed',
  box: 'box',
  terrarium: 'plant',
};

const SPOT_ACTIVITY: Partial<Record<Spot, ActivityId>> = {
  window: 'window',
  fishbowl: 'fishbowl',
  tree: 'tree',
  rug: 'rug',
  plant: 'plant',
  shelf: 'shelf',
  sunbeam: 'sunbeam',
  box: 'box',
};

export interface ObjectHandlers {
  onObject(act: RoomObject, e: MouseEvent): void;
  onArrive(spot: Spot): void;
}

export function createObjectHandlers(ctx: AppCtx, scene: () => HomeScene | null, beforeClick: () => void): ObjectHandlers {
  let pending: ActivityId | null = null;

  const toggleRoomClass = (cls: string): void => {
    scene()?.room.el.classList.toggle(cls);
    sfx.pop();
  };

  const onObject = (act: RoomObject, e: MouseEvent): void => {
    beforeClick();
    const cat = ctx.state.cat;
    switch (act) {
      case 'bowl':
        return ctx.openSheet('food');
      case 'portrait':
        return ctx.openSheet('collections');
      case 'litter':
        if (ctx.dispatch(cleanLitter(ctx.state, ctx.now()), { x: e.clientX, y: e.clientY })) {
          sfx.pop();
          burst(e.clientX, e.clientY, ['✨', '🧹'], 4);
          ctx.toast(t('toast.litterDone'), '✨');
        }
        return;
      case 'clock':
        sfx.pop();
        return ctx.toast((e.target as HTMLElement).closest<HTMLElement>('.clock')?.dataset.label ?? '', '🕰️');
      case 'lights':
        return toggleRoomClass('lights-party');
      case 'lamp':
        return toggleRoomClass('lamp-off');
      case 'disco':
        return toggleRoomClass('party');
      case 'crystal':
        sfx.pop();
        return ctx.toast(FORTUNES[Math.floor(Math.random() * FORTUNES.length)], '🔮');
      case 'toybasket':
        ctx.dispatch(interact(ctx.state, 'yarn', ctx.now()), { x: e.clientX, y: e.clientY });
        return;
      case 'bed':
        if (cat && cat.energy <= 80 && !cat.asleep) {
          if (ctx.dispatch(toggleSleep(ctx.state, ctx.now()))) ctx.goTo('bed', 60_000);
          return;
        }
        break;
    }
    const spot = OBJECT_SPOT[act];
    if (!spot || !cat) return;
    if (cat.asleep) return ctx.toast(t('denied.asleep', { name: cat.name }), '😴');
    sfx.pop();
    scene()?.actor.request(spot, 6000);
    pending = SPOT_ACTIVITY[spot] ?? null;
  };

  const onArrive = (spot: Spot): void => {
    const id = SPOT_ACTIVITY[spot];
    if (!id) return;
    const asked = pending === id;
    pending = null;
    const result = doActivity(ctx.state, id, ctx.now());
    const denied = result.events.find((e) => e.type === 'denied');
    if (denied) {
      if (asked && denied.type === 'denied' && denied.reason === 'again') ctx.toast(t('denied.again'), '🐾');
      return;
    }
    ctx.dispatch(result);
    if (id === 'rug') {
      const actor = scene()?.actor.el;
      actor?.classList.add('kneading');
      setTimeout(() => actor?.classList.remove('kneading'), 4000);
    }
  };

  return { onObject, onArrive };
}
