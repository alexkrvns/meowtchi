import type { GameResult } from '../../game';

export interface Hud {
  set(key: 'score' | 'lives' | 'pairs', value: number | string): void;
  progress(value: number): void;
}

export interface MiniGame {
  start(): void;
  destroy(): void;
}

export type MiniGameFactory = (arena: HTMLElement, hud: Hud, done: (result: GameResult) => void) => MiniGame;

export function loop(fn: (dt: number, elapsed: number) => void): () => void {
  let raf = 0;
  let last = performance.now();
  const start = last;
  const frame = (now: number): void => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    fn(dt, (now - start) / 1000);
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(raf);
}
