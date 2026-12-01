import { describe, expect, it } from 'vitest';
import { mix, seasonOf, skyAt } from './sky';

const at = (h: number, m = 0): Date => new Date(2026, 11, 1, h, m);

describe('sky', () => {
  it('mixes colors', () => {
    expect(mix('#000000', '#ffffff', 0.5)).toBe('#808080');
    expect(mix('#ff0000', '#0000ff', 0)).toBe('#ff0000');
  });

  it('is dark at midnight and bright at noon', () => {
    expect(skyAt(at(0)).night).toBe(1);
    expect(skyAt(at(12)).night).toBe(0);
    expect(skyAt(at(12)).sun.visible).toBe(true);
    expect(skyAt(at(12)).moon.visible).toBe(false);
    expect(skyAt(at(23)).moon.visible).toBe(true);
  });

  it('puts the sun highest around midday', () => {
    expect(skyAt(at(12, 45)).sun.y).toBeLessThan(skyAt(at(8)).sun.y);
  });

  it('knows the seasons', () => {
    expect(seasonOf(new Date(2026, 11, 1))).toBe('winter');
    expect(seasonOf(new Date(2026, 3, 1))).toBe('spring');
    expect(seasonOf(new Date(2026, 6, 1))).toBe('summer');
    expect(seasonOf(new Date(2026, 9, 1))).toBe('autumn');
  });
});
