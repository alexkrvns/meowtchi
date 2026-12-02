export const FURS = ['ginger', 'gray', 'black', 'white', 'calico', 'siamese', 'tuxedo', 'cream'] as const;
export const EYES = ['green', 'blue', 'amber', 'odd'] as const;
export const VISIT_ACTIONS = ['pet', 'gift', 'note'] as const;
export type VisitAction = (typeof VISIT_ACTIONS)[number];

export interface Snapshot {
  name: string;
  sex: 'boy' | 'girl';
  fur: string;
  eyes: string;
  traits: string[];
  level: number;
  stage: string;
  mood: string;
  moodLevel: string;
  bond: number;
  outfit: { head: string | null; face: string | null; neck: string | null };
  room: { wallpaper: string; furniture: string[] };
  adoptedAt: number;
}

const ID = /^[a-z][a-zA-Z]{0,23}$/;
const isId = (v: unknown): v is string => typeof v === 'string' && ID.test(v);
const optionalId = (v: unknown): string | null => (isId(v) ? v : null);
const num = (v: unknown, min: number, max: number): number | null =>
  typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : null;

export function cleanText(v: unknown, max: number): string | null {
  if (typeof v !== 'string') return null;
  const text = v.replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
  return text.length ? text : null;
}

export function parseSnapshot(raw: unknown): Snapshot | null {
  if (!raw || typeof raw !== 'object') return null;
  const v = raw as Record<string, unknown>;
  const name = cleanText(v.name, 16);
  const level = num(v.level, 1, 999);
  const bond = num(v.bond, 0, 100);
  const adoptedAt = num(v.adoptedAt, 0, 9e15);
  const outfit = (v.outfit ?? {}) as Record<string, unknown>;
  const room = (v.room ?? {}) as Record<string, unknown>;
  if (!name || level === null || bond === null || adoptedAt === null) return null;
  if (v.sex !== 'boy' && v.sex !== 'girl') return null;
  if (!FURS.includes(v.fur as never) || !EYES.includes(v.eyes as never)) return null;
  if (!Array.isArray(v.traits) || v.traits.length > 2 || !v.traits.every(isId)) return null;
  if (!isId(v.stage) || !isId(v.mood) || !isId(v.moodLevel) || !isId(room.wallpaper)) return null;
  if (!Array.isArray(room.furniture) || room.furniture.length > 24 || !room.furniture.every(isId)) return null;
  return {
    name,
    sex: v.sex,
    fur: v.fur as string,
    eyes: v.eyes as string,
    traits: v.traits as string[],
    level: Math.floor(level),
    stage: v.stage,
    mood: v.mood,
    moodLevel: v.moodLevel,
    bond: Math.round(bond),
    outfit: { head: optionalId(outfit.head), face: optionalId(outfit.face), neck: optionalId(outfit.neck) },
    room: { wallpaper: room.wallpaper as string, furniture: room.furniture as string[] },
    adoptedAt,
  };
}

export function parseVisit(raw: unknown): { action: VisitAction; message: string | null } | null {
  if (!raw || typeof raw !== 'object') return null;
  const v = raw as Record<string, unknown>;
  if (!VISIT_ACTIONS.includes(v.action as never)) return null;
  const message = cleanText(v.message, 140);
  if (v.action === 'note' && !message) return null;
  return { action: v.action as VisitAction, message };
}

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const CODE_RE = /^MEOW-[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{4}$/;

export function makeCode(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < 4; i++) out += ALPHABET[bytes[i] % ALPHABET.length];
  return `MEOW-${out}`;
}

export function normalizeCode(v: string): string | null {
  const code = v.trim().toUpperCase().replace(/^MEOW-?/, 'MEOW-');
  const full = code.startsWith('MEOW-') ? code : `MEOW-${code}`;
  return CODE_RE.test(full) ? full : null;
}
