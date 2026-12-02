import type { TrickId } from '../../game/content';
import type { ActionResult, GameId, GameState } from '../../game';
import type { CatActor } from '../scene/actor';
import type { RoomView } from '../scene/room';
import type { Visitor } from '../scene/visitor';

export type SheetKind =
  | 'food'
  | 'play'
  | 'care'
  | 'shop'
  | 'more'
  | 'awards'
  | 'diary'
  | 'profile'
  | 'status'
  | 'collections'
  | 'tricks'
  | 'goals'
  | 'friends';

export type Reaction = 'purr' | 'hiss' | 'eat' | 'grumpy' | 'tired';

export interface AppCtx {
  readonly state: GameState;
  dispatch(result: ActionResult, origin?: { x: number; y: number }): boolean;
  toast(text: string, icon?: string): void;
  openSheet(kind: SheetKind): void;
  closeSheet(): void;
  startGame(id: GameId): void;
  react(face: Reaction, ms: number): void;
  goTo(spot: 'bowl' | 'litter' | 'window' | 'box' | 'bed', stay?: number): void;
  performTrick(trick: TrickId): void;
  catCenter(): { x: number; y: number };
  now(): number;
  visit(code: string): void;
}

export interface HomeScene {
  readonly room: RoomView;
  readonly actor: CatActor;
  readonly visitor: Visitor | null;
  react(face: Reaction, ms: number): void;
  catCenter(): { x: number; y: number };
  isBusy(): boolean;
}
