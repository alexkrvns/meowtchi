CREATE TABLE IF NOT EXISTS players (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  token_hash TEXT NOT NULL,
  snapshot TEXT,
  ip_hash TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS players_ip ON players (ip_hash, created_at);

CREATE TABLE IF NOT EXISTS visits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  host_id TEXT NOT NULL,
  guest_id TEXT NOT NULL,
  guest_name TEXT NOT NULL,
  guest_cat TEXT NOT NULL,
  action TEXT NOT NULL,
  message TEXT,
  created_at INTEGER NOT NULL,
  seen INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS visits_host ON visits (host_id, created_at DESC);
CREATE INDEX IF NOT EXISTS visits_guest ON visits (guest_id, host_id, created_at DESC);
