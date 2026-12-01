import { describe, expect, it } from 'vitest';
import { format, setSex, tk } from './i18n';

describe('format', () => {
  it('fills params', () => {
    expect(format('{name} is {mood}', { name: 'Mochi', mood: 'happy' })).toBe('Mochi is happy');
    expect(format('{missing}')).toBe('{missing}');
  });

  it('picks pronouns', () => {
    setSex('boy');
    expect(format('Give [[him|her]] a minute')).toBe('Give him a minute');
    setSex('girl');
    expect(format('Give [[him|her]] a minute')).toBe('Give her a minute');
  });

  it('falls back to the key for unknown dynamic keys', () => {
    expect(tk('item.bow')).toBe('Pink bow');
    expect(tk('nope.nope')).toBe('nope.nope');
  });
});
