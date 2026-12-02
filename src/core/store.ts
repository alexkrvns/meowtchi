import type { ActionResult, GameEvent, GameState } from '../game';

export interface Origin {
  x: number;
  y: number;
}

export type DeniedEvent = Extract<GameEvent, { type: 'denied' }>;
export type ChangeSource = 'action' | 'tick';
type Unsubscribe = () => void;

export class Store {
  private current: GameState;
  private readonly changeListeners = new Set<(source: ChangeSource) => void>();
  private readonly eventListeners = new Set<(event: GameEvent, origin?: Origin) => void>();
  private readonly deniedListeners = new Set<(event: DeniedEvent) => void>();

  constructor(
    initial: GameState,
    private readonly persist: (state: GameState) => void,
  ) {
    this.current = initial;
  }

  get state(): GameState {
    return this.current;
  }

  replace(next: GameState): void {
    this.current = next;
    this.persist(next);
    this.emitChange('action');
  }

  dispatch(result: ActionResult, origin?: Origin, options: { silent?: boolean; source?: ChangeSource } = {}): boolean {
    const denied = result.events.find((e): e is DeniedEvent => e.type === 'denied');
    if (denied) {
      for (const fn of this.deniedListeners) fn(denied);
      return false;
    }
    this.current = result.state;
    this.persist(result.state);
    if (!options.silent) for (const event of result.events) for (const fn of this.eventListeners) fn(event, origin);
    this.emitChange(options.source ?? 'action');
    return true;
  }

  save(): void {
    this.persist(this.current);
  }

  subscribe(fn: (source: ChangeSource) => void): Unsubscribe {
    this.changeListeners.add(fn);
    return () => this.changeListeners.delete(fn);
  }

  onEvent(fn: (event: GameEvent, origin?: Origin) => void): Unsubscribe {
    this.eventListeners.add(fn);
    return () => this.eventListeners.delete(fn);
  }

  onDenied(fn: (event: DeniedEvent) => void): Unsubscribe {
    this.deniedListeners.add(fn);
    return () => this.deniedListeners.delete(fn);
  }

  private emitChange(source: ChangeSource): void {
    for (const fn of this.changeListeners) fn(source);
  }
}
