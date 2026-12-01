import { t } from '../../core/i18n';
import { interact } from '../../game';
import { h } from '../lib/dom';
import type { AppCtx, HomeScene } from './context';

const DURATION_MS = 15_000;
const REWARD_EVERY_MS = 2_500;
const MIN_ENERGY = 10;

export interface Laser {
  start(): void;
  stop(announce?: boolean): void;
}

export function createLaser(ctx: AppCtx, scene: () => HomeScene | null): Laser {
  let timer = 0;
  let chip: HTMLElement | null = null;

  const stop = (announce = false): void => {
    if (!timer) return;
    clearInterval(timer);
    timer = 0;
    const s = scene();
    s?.room.laser(false);
    s?.actor.chase(null);
    chip?.remove();
    chip = null;
    if (announce && ctx.state.cat) ctx.toast(t('toast.laserEnd'), '🔴');
  };

  const start = (): void => {
    const s = scene();
    const cat = ctx.state.cat;
    if (!s || !cat) return;
    if (cat.asleep || cat.energy < MIN_ENERGY) {
      ctx.dispatch(interact(ctx.state, 'laser', ctx.now()));
      return;
    }
    s.room.laser(true);
    const started = performance.now();
    let lastReward = started;
    chip = h('button', { class: 'laser-chip glass', onclick: () => stop(true) }, h('span', { class: 'rec' }), t('laser.hint'), h('b', null, t('laser.stop')));
    s.room.el.parentElement?.append(chip);
    timer = window.setInterval(() => {
      const x = Number(s.room.el.dataset.laserX ?? NaN);
      if (!Number.isNaN(x)) s.actor.chase(x);
      if (performance.now() - lastReward > REWARD_EVERY_MS) {
        lastReward = performance.now();
        const ok = ctx.dispatch(interact(ctx.state, 'laser', ctx.now()));
        if (!ok || (ctx.state.cat?.energy ?? 0) < MIN_ENERGY) return stop(true);
      }
      if (performance.now() - started > DURATION_MS) stop(true);
    }, 300);
  };

  return { start, stop };
}
