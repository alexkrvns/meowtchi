import { sfx } from '../../core/audio';
import { canPlay, finishGame, gameReward, type GameId, type GameResult } from '../../game';
import { t, type Key } from '../../core/i18n';
import type { AppCtx } from '../home/context';
import { h, transition } from '../lib/dom';
import { confetti } from '../lib/effects';
import { coinSvg } from '../lib/icons';
import { fishRain } from './fishRain';
import { memory } from './memory';
import { mouseHunt } from './mouseHunt';
import type { Hud, MiniGame, MiniGameFactory } from './types';

const GAMES: Record<GameId, MiniGameFactory> = { mouseHunt, fishRain, memory };
const HUD_KEYS: Record<GameId, ('score' | 'lives' | 'pairs')[]> = {
  mouseHunt: ['score'],
  fishRain: ['score', 'lives'],
  memory: ['pairs'],
};

export function openGame(id: GameId, ctx: AppCtx, onClose: () => void): void {
  let game: MiniGame | null = null;
  let timers: number[] = [];

  const values = new Map<string, HTMLElement>();
  const hudEl = h(
    'div',
    { class: 'game-hud' },
    ...HUD_KEYS[id].map((key) => {
      const v = h('strong', null, '0');
      values.set(key, v);
      return h('span', { class: 'hud-item' }, h('small', null, t(`game.${key}` as Key)), v);
    }),
  );
  const bar = h('span');
  const arena = h('div', { class: `arena arena-${id}` });
  const overlay = h('div', { class: 'game-overlay' });
  const screen = h(
    'section',
    { class: 'game-screen', role: 'dialog', 'aria-label': t(`game.${id}` as Key) },
    h(
      'header',
      { class: 'game-top' },
      h('button', { class: 'icon-btn', 'aria-label': t('game.quit'), onclick: () => close() }, '✕'),
      h('h2', null, t(`game.${id}` as Key)),
      hudEl,
    ),
    h('div', { class: 'timebar' }, bar),
    arena,
    id === 'fishRain' ? h('p', { class: 'controls-hint' }, t('game.controls.fish')) : null,
    overlay,
  );

  const hud: Hud = {
    set: (key, value) => {
      const el = values.get(key);
      if (el) el.textContent = String(value);
    },
    progress: (v) => {
      bar.style.transform = `scaleX(${Math.max(0, Math.min(1, v))})`;
      bar.classList.toggle('low', v < 0.2);
    },
  };

  const onKey = (e: KeyboardEvent): void => {
    if (e.key === 'Escape') close();
  };

  function begin(): void {
    arena.replaceChildren();
    hud.progress(1);
    game = GAMES[id](arena, hud, finish);
    countdown(() => game?.start());
  }

  function countdown(then: () => void): void {
    const steps = [t('game.ready'), '3', '2', '1', t('game.go')];
    overlay.replaceChildren();
    overlay.classList.add('show');
    steps.forEach((label, i) => {
      timers.push(
        window.setTimeout(() => {
          overlay.replaceChildren(h('div', { class: 'count' }, label));
          if (i > 0) sfx.pop();
        }, i * 550),
      );
    });
    timers.push(
      window.setTimeout(() => {
        overlay.classList.remove('show');
        overlay.replaceChildren();
        then();
      }, steps.length * 550),
    );
  }

  function finish(result: GameResult): void {
    const prevBest = ctx.state.best[id];
    const { coins, bonus } = gameReward(ctx.state, id, result.score, ctx.now());
    ctx.dispatch(finishGame(ctx.state, id, result, ctx.now()));
    const record = result.score > prevBest && prevBest > 0;
    if (record || result.won) confetti();
    sfx.levelUp();
    const title = result.won ? t('game.won') : id === 'fishRain' && hasNoLives() ? t('game.lost') : t('game.over');
    const again = canPlay(ctx.state, ctx.now()) === null;
    overlay.replaceChildren(
      h(
        'div',
        { class: 'result' },
        h('h3', null, title),
        h('div', { class: 'big-score' }, String(Math.floor(result.score))),
        h('p', { class: 'earned', html: `${coinSvg()} ${t('game.earned', { coins })}` }),
        bonus ? h('p', { class: 'bonus' }, `✨ ${t('game.moodBonus')}`) : null,
        record ? h('p', { class: 'record' }, `🏆 ${t('game.newBest')}`) : null,
        h(
          'div',
          { class: 'row' },
          again ? h('button', { class: 'btn primary', onclick: begin }, t('game.again')) : null,
          h('button', { class: 'btn ghost', onclick: () => close() }, t('game.back')),
        ),
      ),
    );
    overlay.classList.add('show');
  }

  const hasNoLives = (): boolean => (values.get('lives')?.textContent ?? '').indexOf('❤') === -1;

  function close(): void {
    game?.destroy();
    timers.forEach(clearTimeout);
    timers = [];
    removeEventListener('keydown', onKey);
    transition(() => {
      screen.remove();
      onClose();
    });
  }

  addEventListener('keydown', onKey);
  transition(() => document.body.append(screen));
  begin();
}
