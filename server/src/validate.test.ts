import { describe, expect, it } from 'vitest';
import { cleanText, makeCode, normalizeCode, parseSnapshot, parseVisit } from './validate';

const snap = {
  name: 'Mochi',
  sex: 'girl',
  fur: 'calico',
  eyes: 'odd',
  traits: ['cuddly'],
  level: 4,
  stage: 'junior',
  mood: 'happy',
  moodLevel: 'joyful',
  bond: 40.4,
  outfit: { head: 'crown', face: null, neck: 'bowtie' },
  room: { wallpaper: 'cozy', furniture: ['rug', 'bed'] },
  adoptedAt: 1_700_000_000_000,
};

describe('validation', () => {
  it('accepts a clean snapshot and normalizes it', () => {
    expect(parseSnapshot(snap)).toMatchObject({ name: 'Mochi', bond: 40, outfit: { head: 'crown', face: null } });
  });

  it('rejects unknown values and injection attempts', () => {
    expect(parseSnapshot({ ...snap, fur: 'rainbow' })).toBeNull();
    expect(parseSnapshot({ ...snap, room: { wallpaper: '<script>', furniture: [] } })).toBeNull();
    expect(parseSnapshot({ ...snap, traits: ['a', 'b', 'c'] })).toBeNull();
    expect(parseSnapshot({ ...snap, name: '<b></b>' })?.name).toBe('b/b');
    expect(parseSnapshot(null)).toBeNull();
  });

  it('cleans visit messages', () => {
    expect(parseVisit({ action: 'note', message: '  hi\\n there  ' })).toEqual({ action: 'note', message: 'hi\\n there' });
    expect(parseVisit({ action: 'note', message: '   ' })).toBeNull();
    expect(parseVisit({ action: 'gift' })).toEqual({ action: 'gift', message: null });
    expect(parseVisit({ action: 'hack' })).toBeNull();
    expect(cleanText('x'.repeat(500), 140)).toHaveLength(140);
  });

  it('makes and normalizes friend codes', () => {
    const code = makeCode(new Uint8Array([0, 1, 2, 3]));
    expect(code).toBe('MEOW-ABCD');
    expect(normalizeCode('meow-abcd')).toBe('MEOW-ABCD');
    expect(normalizeCode('abcd')).toBe('MEOW-ABCD');
    expect(normalizeCode('MEOW-AB0D')).toBeNull();
  });
});
