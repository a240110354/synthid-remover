-- Site events: what /api/_site/events keeps, once per permitted event.
-- One event per row; ids are add-only and never reused. Schema changes go in
-- a later migration; the 90-day cleanup is a separate operation the owner
-- runs by hand (never an automatic deletion installed here).
-- Applied with:
--   npx wrangler d1 migrations apply DB --env preview --remote
--   npx wrangler d1 migrations apply DB --env production --remote

CREATE TABLE IF NOT EXISTS shipsite_events (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT NOT NULL,
  props TEXT NOT NULL,
  occurred_at TEXT NOT NULL,
  sid TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_events_occurred_at
  ON shipsite_events (occurred_at);
