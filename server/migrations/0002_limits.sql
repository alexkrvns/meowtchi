ALTER TABLE players ADD COLUMN ip_hash TEXT;
CREATE INDEX IF NOT EXISTS players_ip ON players (ip_hash, created_at);
