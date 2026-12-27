-- Synthid Remover's own tables. Applied with:
--   npx wrangler d1 migrations apply DB --env preview --remote
--   npx wrangler d1 migrations apply DB --env production --remote
-- (the D1 database itself is provisioned by the owner; the account quota
-- blocked creation at build time — see .shipsite/memory.md)

-- The contact form's messages: what the Worker stores so the owner can reply.
CREATE TABLE IF NOT EXISTS shipsite_contact_messages (
  id TEXT PRIMARY KEY,
  path TEXT NOT NULL,
  payload TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_contact_time ON shipsite_contact_messages (created_at);

-- Usage summaries the Worker keeps for paid plans' monthly counts.
CREATE TABLE IF NOT EXISTS usage_events (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  client_event_id TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_usage_dedupe
  ON usage_events (user_id, client_event_id);
