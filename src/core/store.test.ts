import { describe, expect, it, vi } from 'vitest';
import { adopt, createInitialState, feed, pet } from '../game';
import { Store } from './store';

const T0 = new Date(2026, 11, 1, 12).getTime();
const game = () => adopt(createInitialState(T0), { name: 'Pixel', sex: 'boy', fur: 'ginger', eyes: 'green', traits: [] }, T0, () => 0.3);

describe('Store', () => {
  it('applies results, persists and notifies', () => {
    const persist = vi.fn();
    const store = new Store(game(), persist);
    const changed = vi.fn();
    const events = vi.fn();
    store.subscribe(changed);
    store.onEvent(events);
    expect(store.dispatch(pet(store.state, T0))).toBe(true);
    expect(persist).toHaveBeenCalledOnce();
    expect(changed).toHaveBeenCalledOnce();
    expect(events).toHaveBeenCalledWith({ type: 'purr' }, undefined);
  });

  it('reports denials without changing state', () => {
    const store = new Store({ ...game(), coins: 0 }, () => {});
    const denied = vi.fn();
    store.onDenied(denied);
    const before = store.state;
    expect(store.dispatch(feed(store.state, 'shrimp', T0))).toBe(false);
    expect(store.state).toBe(before);
    expect(denied).toHaveBeenCalledWith({ type: 'denied', reason: 'locked' });
  });

  it('can apply results silently', () => {
    const store = new Store(game(), () => {});
    const events = vi.fn();
    store.onEvent(events);
    store.dispatch(pet(store.state, T0), undefined, { silent: true });
    expect(events).not.toHaveBeenCalled();
  });

  it('unsubscribes', () => {
    const store = new Store(game(), () => {});
    const changed = vi.fn();
    const off = store.subscribe(changed);
    off();
    store.dispatch(pet(store.state, T0));
    expect(changed).not.toHaveBeenCalled();
  });
});
