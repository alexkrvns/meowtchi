import { moodLevel, moodOf, moodScore, stage, type GameState } from '../game';

export const API_URL: string = import.meta.env.VITE_API_URL ?? 'https://meowtchi-api.meowtchi-server.workers.dev';
const KEY = 'meowtchi.online';
const FRIENDS_KEY = 'meowtchi.friendCodes';

export interface Account {
  id: string;
  code: string;
  token: string;
}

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

export interface GuestbookEntry {
  guestName: string;
  guestCat: { fur: string; eyes: string; code?: string };
  action: 'pet' | 'gift' | 'note';
  message: string | null;
  createdAt: number;
}

export interface RoomData {
  code: string;
  snapshot: Snapshot;
  guestbook: GuestbookEntry[];
}

export interface InboxVisit extends GuestbookEntry {
  id: number;
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

const read = <T>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};

export const account = (): Account | null => read<Account | null>(KEY, null);

export const sanitizeFriendCodes = (list: readonly string[], own: string | null): string[] =>
  [...new Set(list)].filter((code) => code !== own).slice(-30);

export const isOwnCode = (code: string): boolean => account()?.code === code;

export function friendCodes(): string[] {
  const stored = read<string[]>(FRIENDS_KEY, []);
  const clean = sanitizeFriendCodes(stored, account()?.code ?? null);
  if (clean.length !== stored.length) localStorage.setItem(FRIENDS_KEY, JSON.stringify(clean));
  return clean;
}

export function addFriendCode(code: string): boolean {
  if (isOwnCode(code)) return false;
  const list = friendCodes();
  if (!list.includes(code)) localStorage.setItem(FRIENDS_KEY, JSON.stringify(sanitizeFriendCodes([...list, code], account()?.code ?? null)));
  return true;
}

export function removeFriendCode(code: string): void {
  localStorage.setItem(FRIENDS_KEY, JSON.stringify(friendCodes().filter((c) => c !== code)));
}

export function normalizeCode(v: string): string | null {
  const raw = v.trim().toUpperCase().replace(/\s+/g, '');
  const code = raw.startsWith('MEOW-') ? raw : raw.startsWith('MEOW') ? `MEOW-${raw.slice(4)}` : `MEOW-${raw}`;
  return /^MEOW-[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{4}$/.test(code) ? code : null;
}

async function request<T>(path: string, init: RequestInit = {}, auth = false): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const acc = account();
  if (auth && acc) headers.Authorization = `Bearer ${acc.token}`;
  const res = await fetch(`${API_URL}${path}`, { ...init, headers });
  const body = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) throw new ApiError(res.status, body.error ?? 'network error');
  return body as T;
}

export async function ensureAccount(): Promise<Account> {
  const existing = account();
  if (existing) return existing;
  const created = await request<Account>('/api/players', { method: 'POST' });
  localStorage.setItem(KEY, JSON.stringify(created));
  return created;
}

export function toSnapshot(state: GameState, now: number): Snapshot | null {
  const cat = state.cat;
  if (!cat) return null;
  return {
    name: cat.name,
    sex: cat.sex,
    fur: cat.fur,
    eyes: cat.eyes,
    traits: cat.traits,
    level: cat.level,
    stage: stage(cat),
    mood: moodOf(cat),
    moodLevel: moodLevel(moodScore(state, now)),
    bond: Math.round(cat.bond),
    outfit: cat.outfit,
    room: { wallpaper: state.room.wallpaper, furniture: state.room.furniture },
    adoptedAt: cat.adoptedAt,
  };
}

export async function publish(state: GameState, now: number): Promise<void> {
  const acc = account();
  const snap = toSnapshot(state, now);
  if (!acc || !snap) return;
  await request(`/api/players/${acc.id}/snapshot`, { method: 'PUT', body: JSON.stringify(snap) }, true);
}

export const fetchRoom = (code: string): Promise<RoomData> => request<RoomData>(`/api/rooms/${encodeURIComponent(code)}`);

export const sendVisit = (code: string, action: 'pet' | 'gift' | 'note', message?: string): Promise<{ ok: true }> =>
  request(`/api/rooms/${encodeURIComponent(code)}/visits`, { method: 'POST', body: JSON.stringify({ action, message }) }, true);

export async function fetchInbox(): Promise<InboxVisit[]> {
  const acc = account();
  if (!acc) return [];
  const { visits } = await request<{ visits: InboxVisit[] }>(`/api/players/${acc.id}/inbox`, {}, true);
  return visits;
}

export async function ackInbox(upTo: number): Promise<void> {
  const acc = account();
  if (!acc) return;
  await request(`/api/players/${acc.id}/inbox/ack`, { method: 'POST', body: JSON.stringify({ upTo }) }, true);
}

export const shareLink = (code: string): string => `${location.origin}${location.pathname}?visit=${code}`;
