import { describe, expect, it } from 'vitest';
import { normalizeCode, sanitizeFriendCodes } from './online';

describe('friend codes', () => {
  it('never keeps your own code and drops duplicates', () => {
    expect(sanitizeFriendCodes(['MEOW-AAAA', 'MEOW-BBBB', 'MEOW-AAAA', 'MEOW-ME22'], 'MEOW-ME22')).toEqual(['MEOW-AAAA', 'MEOW-BBBB']);
    expect(sanitizeFriendCodes(['MEOW-AAAA'], null)).toEqual(['MEOW-AAAA']);
  });

  it('normalizes what people type', () => {
    expect(normalizeCode(' meow-4k2p ')).toBe('MEOW-4K2P');
    expect(normalizeCode('4k2p')).toBe('MEOW-4K2P');
    expect(normalizeCode('MEOW4K2P')).toBe('MEOW-4K2P');
    expect(normalizeCode('MEOW-0000')).toBeNull();
  });
});
