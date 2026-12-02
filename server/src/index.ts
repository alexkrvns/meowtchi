import { CODE_RE, makeCode, normalizeCode, parseSnapshot, parseVisit, type Snapshot } from './validate';

interface Env {
  DB: D1Database;
  ALLOWED_ORIGINS: string;
  IP_SALT?: string;
}

interface PlayerRow {
  id: string;
  code: string;
  token_hash: string;
  snapshot: string | null;
  updated_at: number;
}

const VISIT_COOLDOWN_MS = 5 * 60_000;
const DAILY_VISIT_CAP = 40;
const MAX_BODY = 8_000;
const SNAPSHOT_MIN_INTERVAL_MS = 30_000;
const REGISTRATIONS_PER_HOUR = 5;
const REGISTRATIONS_PER_DAY = 20;

const toHex = (buf: ArrayBuffer): string => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const sha256 = async (text: string): Promise<string> => toHex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
const randomToken = (): string => {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

function cors(request: Request, env: Env): Record<string, string> {
  const origin = request.headers.get('Origin') ?? '';
  const allowed = env.ALLOWED_ORIGINS.split(',').map((o) => o.trim());
  return {
    'Access-Control-Allow-Origin': allowed.includes(origin) ? origin : allowed[0],
    'Access-Control-Allow-Methods': 'GET,POST,PUT,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

const json = (data: unknown, status = 200, headers: Record<string, string> = {}): Response =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', ...headers } });

async function readJson(request: Request): Promise<unknown> {
  const text = await request.text();
  if (text.length > MAX_BODY) throw new HttpError(413, 'too large');
  try {
    return JSON.parse(text);
  } catch {
    throw new HttpError(400, 'bad json');
  }
}

async function authenticate(request: Request, env: Env): Promise<PlayerRow> {
  const header = request.headers.get('Authorization') ?? '';
  const [id, secret] = header.replace(/^Bearer\s+/i, '').split('.');
  if (!id || !secret) throw new HttpError(401, 'missing token');
  const row = await env.DB.prepare('SELECT id, code, token_hash, snapshot, updated_at FROM players WHERE id = ?').bind(id).first<PlayerRow>();
  if (!row || row.token_hash !== (await sha256(secret))) throw new HttpError(401, 'bad token');
  return row;
}

async function register(request: Request, env: Env): Promise<Response> {
  const now = Date.now();
  const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown';
  const ipHash = await sha256(`${env.IP_SALT ?? 'meowtchi'}:${ip}`);
  const counts = await env.DB.prepare(
    'SELECT SUM(created_at > ?) AS hour, COUNT(*) AS day FROM players WHERE ip_hash = ? AND created_at > ?',
  )
    .bind(now - 3_600_000, ipHash, now - 86_400_000)
    .first<{ hour: number | null; day: number }>();
  if ((counts?.hour ?? 0) >= REGISTRATIONS_PER_HOUR || (counts?.day ?? 0) >= REGISTRATIONS_PER_DAY) throw new HttpError(429, 'too many new players from this network');
  const id = crypto.randomUUID();
  const secret = randomToken();
  for (let attempt = 0; attempt < 8; attempt++) {
    const code = makeCode(crypto.getRandomValues(new Uint8Array(4)));
    const exists = await env.DB.prepare('SELECT 1 FROM players WHERE code = ?').bind(code).first();
    if (exists) continue;
    await env.DB.prepare('INSERT INTO players (id, code, token_hash, ip_hash, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(id, code, await sha256(secret), ipHash, now, 0)
      .run();
    return json({ id, code, token: `${id}.${secret}` }, 201);
  }
  throw new HttpError(503, 'could not allocate a code');
}

async function saveSnapshot(request: Request, env: Env): Promise<Response> {
  const player = await authenticate(request, env);
  const snapshot = parseSnapshot(await readJson(request));
  if (!snapshot) throw new HttpError(422, 'invalid snapshot');
  if (player.snapshot && Date.now() - player.updated_at < SNAPSHOT_MIN_INTERVAL_MS) return json({ ok: true, code: player.code, throttled: true });
  await env.DB.prepare('UPDATE players SET snapshot = ?, updated_at = ? WHERE id = ?').bind(JSON.stringify(snapshot), Date.now(), player.id).run();
  return json({ ok: true, code: player.code });
}

async function getRoom(code: string, env: Env): Promise<Response> {
  const host = await env.DB.prepare('SELECT id, code, snapshot FROM players WHERE code = ?').bind(code).first<PlayerRow>();
  if (!host?.snapshot) throw new HttpError(404, 'no such room');
  const { results } = await env.DB.prepare(
    'SELECT guest_name, guest_cat, action, message, created_at FROM visits WHERE host_id = ? ORDER BY created_at DESC LIMIT 12',
  )
    .bind(host.id)
    .all<{ guest_name: string; guest_cat: string; action: string; message: string | null; created_at: number }>();
  return json({
    code: host.code,
    snapshot: JSON.parse(host.snapshot) as Snapshot,
    guestbook: results.map((r) => ({ guestName: r.guest_name, guestCat: JSON.parse(r.guest_cat), action: r.action, message: r.message, createdAt: r.created_at })),
  });
}

async function visit(code: string, request: Request, env: Env): Promise<Response> {
  const guest = await authenticate(request, env);
  if (!guest.snapshot) throw new HttpError(409, 'create your cat first');
  const body = parseVisit(await readJson(request));
  if (!body) throw new HttpError(422, 'invalid visit');
  const host = await env.DB.prepare('SELECT id FROM players WHERE code = ?').bind(code).first<{ id: string }>();
  if (!host) throw new HttpError(404, 'no such room');
  if (host.id === guest.id) throw new HttpError(400, 'that is your own room');
  const now = Date.now();
  const recent = await env.DB.prepare('SELECT created_at FROM visits WHERE guest_id = ? AND host_id = ? AND action = ? ORDER BY created_at DESC LIMIT 1')
    .bind(guest.id, host.id, body.action)
    .first<{ created_at: number }>();
  if (recent && now - recent.created_at < VISIT_COOLDOWN_MS) throw new HttpError(429, 'slow down');
  const today = await env.DB.prepare('SELECT COUNT(*) AS n FROM visits WHERE guest_id = ? AND created_at > ?').bind(guest.id, now - 86_400_000).first<{ n: number }>();
  if ((today?.n ?? 0) >= DAILY_VISIT_CAP) throw new HttpError(429, 'daily limit');
  const snap = JSON.parse(guest.snapshot) as Snapshot;
  await env.DB.prepare('INSERT INTO visits (host_id, guest_id, guest_name, guest_cat, action, message, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .bind(host.id, guest.id, snap.name, JSON.stringify({ fur: snap.fur, eyes: snap.eyes, code: guest.code }), body.action, body.message, now)
    .run();
  return json({ ok: true }, 201);
}

async function inbox(request: Request, env: Env): Promise<Response> {
  const player = await authenticate(request, env);
  const { results } = await env.DB.prepare(
    'SELECT id, guest_name, guest_cat, action, message, created_at FROM visits WHERE host_id = ? AND seen = 0 ORDER BY id ASC LIMIT 50',
  )
    .bind(player.id)
    .all<{ id: number; guest_name: string; guest_cat: string; action: string; message: string | null; created_at: number }>();
  return json({
    visits: results.map((r) => ({ id: r.id, guestName: r.guest_name, guestCat: JSON.parse(r.guest_cat), action: r.action, message: r.message, createdAt: r.created_at })),
  });
}

async function ack(request: Request, env: Env): Promise<Response> {
  const player = await authenticate(request, env);
  const body = (await readJson(request)) as { upTo?: unknown };
  if (typeof body.upTo !== 'number') throw new HttpError(422, 'upTo required');
  await env.DB.prepare('UPDATE visits SET seen = 1 WHERE host_id = ? AND id <= ?').bind(player.id, body.upTo).run();
  return json({ ok: true });
}

async function route(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const parts = url.pathname.replace(/\/+$/, '').split('/').filter(Boolean);
  if (parts[0] !== 'api') throw new HttpError(404, 'not found');
  const [, resource, key, sub, sub2] = parts;
  const m = request.method;
  if (resource === 'health') return json({ ok: true });
  if (resource === 'players' && !key && m === 'POST') return register(request, env);
  if (resource === 'players' && key && sub === 'snapshot' && m === 'PUT') return saveSnapshot(request, env);
  if (resource === 'players' && key && sub === 'inbox' && !sub2 && m === 'GET') return inbox(request, env);
  if (resource === 'players' && key && sub === 'inbox' && sub2 === 'ack' && m === 'POST') return ack(request, env);
  if (resource === 'rooms' && key) {
    const code = normalizeCode(decodeURIComponent(key));
    if (!code || !CODE_RE.test(code)) throw new HttpError(400, 'bad code');
    if (!sub && m === 'GET') return getRoom(code, env);
    if (sub === 'visits' && m === 'POST') return visit(code, request, env);
  }
  throw new HttpError(404, 'not found');
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const headers = cors(request, env);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    try {
      const res = await route(request, env);
      for (const [k, v] of Object.entries(headers)) res.headers.set(k, v);
      return res;
    } catch (err) {
      const status = err instanceof HttpError ? err.status : 500;
      const message = err instanceof HttpError ? err.message : 'server error';
      return json({ error: message }, status, headers);
    }
  },
} satisfies ExportedHandler<Env>;
