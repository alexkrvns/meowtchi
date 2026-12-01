import type { ActionResult, GameId, GameState } from '../game/state';

export type SheetKind = 'food' | 'play' | 'care' | 'shop' | 'more' | 'awards' | 'diary' | 'profile' | 'status' | 'collections' | 'tricks';

/** What UI modules can do with the running app. */
export interface AppCtx {
  readonly state: GameState;
  dispatch(result: ActionResult, origin?: { x: number; y: number }): boolean;
  toast(text: string, icon?: string): void;
  openSheet(kind: SheetKind): void;
  closeSheet(): void;
  startGame(id: GameId): void;
  react(face: 'purr' | 'hiss' | 'eat', ms: number): void;
  goTo(spot: 'bowl' | 'litter' | 'window' | 'box' | 'bed', stay?: number): void;
  performTrick(trick: import('../game/content').TrickId): void;
  catCenter(): { x: number; y: number };
  now(): number;
}
