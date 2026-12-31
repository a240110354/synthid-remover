# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
_(none yet)_

## Product decisions
_(none yet)_

## Open issues
- 2026-12-31 · Events route /api/_site/events ships complete (server-only names rejected, 503 storage_unavailable when unbound, migrations/0002_events.sql) but stays dark until a synthid-remover D1 database is provisioned and bound as  — why: check_site_setup answers database_map_unverified on every read (2026-12-31) and wrangler d1 create was refused at the account's D1 cap; page_view persistence was only proven on an isolated local D1. (from run_6116fb2b-a97)
- 2026-12-26 · QA keeps finding: site-outcome:contact-not-stored: QA sent a message through the contact form on /contact/ and the preview Worker's database (bound as DB) holds no row of it in shipsite_contact_messages after 18s. The fo — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_afcc6fb4-9f9-infra-qa)
- 2026-12-26 · Contact storage blocked: Cloudflare account is at its D1 database cap (11 databases, create refused 2026-12-26); no synthid-remover DB or DB binding exists yet. Code fix shipped in backend/api.mjs: ensureContactTable(env — why: wrangler d1 create synthid-remover-preview and synthid-remover both answered "You have reached the maximum number of D1 databases for your account"; verified end to end locally with a temp local-only binding: empty D1 + first POST → table+index created, {"stor (from run_1c870160-f76)
- 2026-12-25 · Maker chose stop: The Cloudflare account owner must make room for two D1 databases by raising the account limit or safely freeing two unused slots. ShipSite can then provision se — why: This retry confirmed the account quota is still exhausted. Wrangler found no database for this site and Cloudflare rejected preview database creation. Neither environment has a verified DB binding, so mandatory setup stops before engineerin (from run_26d4545f-058)
- 2026-12-25 · Maker chose stop: The Cloudflare account owner needs to make two D1 database slots available by increasing the quota or safely freeing unused capacity. The platform can then prov — why: Both engineers confirmed Cloudflare rejected creation at the account limit. Neither environment has a verified DB binding. The contact form must store messages in its own environment’s shipsite_contact_messages table from first preview. Reb [seen 2×] (from run_c34b2d01-515)

## Lessons
_(none yet)_
