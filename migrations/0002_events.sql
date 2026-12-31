-- Site events (measurement): what the Worker stores per visitor session.
-- Applied with:
--   npx wrangler d1 migrations apply DB --env preview --remote
--   npx wrangler d1 migrations apply DB --env production --remote
-- (the D1 database itself is provisioned by the owner; the account quota
-- blocked creation at build time — see .shipsite/memory.md)

CREATE TABLE IF NOT EXISTS shipsite_events (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT NOT NULL,
  props TEXT NOT NULL,
  occurred_at TEXT NOT NULL,
  sid TEXT
);
CREATE INDEX IF NOT EXISTS idx_events_time ON shipsite_events (occurred_at);
CREATE INDEX IF NOT EXISTS idx_events_sid ON shipsite_events (sid, occurred_at);
