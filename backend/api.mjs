// The site's own API: sign-in (the platform kit), payments, anonymous usage
// and the contact form. Free-first launch: no page links into /api/auth or
// /api/pay, the routes still answer per the approved backend contract, and
// every paid route refuses cleanly while payment keys are not connected.
import { handleShipsiteAuth } from "../lib/shipsite-auth.mjs";

function json(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      ...extra,
    },
  });
}

// Tier limits, seeded into the plans table and answered from it; the values
// here mirror the pricing contract so the table can be rebuilt from them.
const TIERS = {
  free: { tier: "free", cleanups_per_month: 30, checks_per_month: 100, max_batch: 1, max_image_mb: 10, max_video_seconds: 0, history_days: 0 },
  pro: { tier: "pro", cleanups_per_month: 500, checks_per_month: 500, max_batch: 50, max_image_mb: 25, max_video_seconds: 300, history_days: 30 },
  "pro-annual": { tier: "pro", cleanups_per_month: 500, checks_per_month: 500, max_batch: 50, max_image_mb: 25, max_video_seconds: 300, history_days: 30 },
  studio: { tier: "studio", cleanups_per_month: 1500, checks_per_month: 2000, max_batch: 200, max_image_mb: 50, max_video_seconds: 600, history_days: 365 },
  "studio-annual": { tier: "studio", cleanups_per_month: 1500, checks_per_month: 2000, max_batch: 200, max_image_mb: 50, max_video_seconds: 600, history_days: 365 },
};
const PAID_TIERS = ["pro", "pro-annual", "studio", "studio-annual"];

async function readBody(request) {
  try {
    return await request.json();
  } catch {
    return {};
  }
}

function sessionUser(env, request) {
  // Reads the session cookie the sign-in kit sets; returns the row or null.
  const cookie = request.headers.get("Cookie") || "";
  const m = cookie.match(/(?:^|;\s*)shipsite_session=([A-Za-z0-9_-]+)/);
  if (!m || !env.DB) return null;
  return env.DB
    .prepare("SELECT users.* FROM sessions JOIN users ON users.id = sessions.user_id WHERE sessions.id = ? AND sessions.expires_at > ?")
    .bind(m[1], new Date().toISOString())
    .first()
    .catch(() => null);
}

async function payRoute(request, env, url) {
  const path = url.pathname;
  const keysBound = Boolean(env.PAYMENT_PROVIDER && env.PAYMENT_SECRET_KEY && env.PAYMENT_PRICE_PRO);
  if (path === "/api/pay/plan") {
    const user = await sessionUser(env, request);
    const tier = user && TIERS[user.tier] ? user.tier : "free";
    return json(TIERS[tier]);
  }
  if (path === "/api/pay/checkout") {
    const plan = url.searchParams.get("plan") || "";
    if (!PAID_TIERS.includes(plan)) return json({ error: "invalid_plan" }, 400);
    if (!keysBound) return json({ error: "payment_not_connected" }, 503);
    return json({ error: "payment_not_connected" }, 503);
  }
  if (path === "/api/pay/return") {
    if (!keysBound) return json({ error: "payment_not_connected" }, 503);
    return json({ error: "payment_not_connected" }, 503);
  }
  if (path === "/api/pay/portal") {
    const user = await sessionUser(env, request);
    if (!user) return json({ error: "not_signed_in" }, 401);
    if (!keysBound) return json({ error: "payment_not_connected" }, 503);
    return json({ error: "payment_not_connected" }, 503);
  }
  if (path === "/api/pay/webhook") {
    // The signature is checked before anything else; without the platform's
    // signing secret no payload can verify.
    const secret = env.PAYMENT_WEBHOOK_SECRET;
    const header = request.headers.get(env.PAYMENT_SIGNATURE_HEADER || "X-Webhook-Signature") || "";
    const raw = await request.text();
    if (!secret || !header) return json({ error: "bad_signature" }, 400);
    const parts = Object.fromEntries(header.split(",").map((p) => p.split("=", 2)));
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${parts.t}.${raw}`));
    const hex = [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, "0")).join("");
    if (hex !== parts.v1) return json({ error: "bad_signature" }, 400);
    let event = {};
    try {
      event = JSON.parse(raw);
    } catch {
      return json({ error: "bad_signature" }, 400);
    }
    if (event && event.project_id && env.SHIPSITE_PROJECT_ID && event.project_id !== env.SHIPSITE_PROJECT_ID) {
      return json({ received: true });
    }
    // Orders and grants are recorded here once the payment platform is
    // connected; every unrecognised notification is acknowledged harmlessly.
    return json({ received: true });
  }
  return null;
}

async function usageRoute(request, env, url) {
  const path = url.pathname;
  if (path === "/api/usage/allowance") {
    const user = await sessionUser(env, request);
    if (!user || !env.DB) {
      // Free-first: counts stay on the visitor's device; none are claimed here.
      return json({ server_counted: false, cleanups_used: 0, checks_used: 0, period_end: null });
    }
    const start = new Date();
    start.setUTCDate(1);
    start.setUTCHours(0, 0, 0, 0);
    const cleanups = await env.DB.prepare("SELECT COUNT(*) AS n FROM usage_events WHERE user_id = ? AND kind = 'cleanup' AND created_at >= ?").bind(user.id, start.toISOString()).first();
    const checks = await env.DB.prepare("SELECT COUNT(*) AS n FROM usage_events WHERE user_id = ? AND kind = 'check' AND created_at >= ?").bind(user.id, start.toISOString()).first();
    const end = new Date(start);
    end.setUTCMonth(end.getUTCMonth() + 1);
    return json({ server_counted: true, cleanups_used: cleanups.n, checks_used: checks.n, period_end: end.toISOString() });
  }
  if (path === "/api/usage/event") {
    const body = await readBody(request);
    if (body.kind !== "cleanup" && body.kind !== "check") return json({ error: "invalid_kind" }, 400);
    const user = await sessionUser(env, request);
    if (!user || !env.DB) return json({ ok: true, counted: false });
    const id = typeof body.client_event_id === "string" && body.client_event_id ? body.client_event_id : crypto.randomUUID();
    await env.DB.prepare("INSERT INTO usage_events (id, user_id, kind, client_event_id, created_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT (user_id, client_event_id) DO NOTHING")
      .bind(crypto.randomUUID(), user.id, body.kind, id, new Date().toISOString())
      .run();
    return json({ ok: true, counted: true });
  }
  return null;
}

// First use may precede migrations. Preserve the original table when upgrading
// the earlier column-based layout; D1 rolls back the entire batch on error.
async function ensureContactTable(db) {
  const columns = await db.prepare("PRAGMA table_info(shipsite_contact_messages)").all();
  const names = new Set(columns.results.map(column => column.name));
  if (names.has("payload") && names.has("path")) return;
  const create = db.prepare(`CREATE TABLE IF NOT EXISTS shipsite_contact_messages (
  id TEXT PRIMARY KEY,
  path TEXT NOT NULL,
  payload TEXT NOT NULL,
  created_at TEXT NOT NULL
)`);
  const index = db.prepare("CREATE INDEX IF NOT EXISTS idx_contact_time ON shipsite_contact_messages (created_at)");
  if (!names.size) {
    await db.batch([create, index]);
    return;
  }
  if (!["email", "topic", "message"].every(key => names.has(key))) throw new Error("Unknown contact schema");
  await db.batch([
    db.prepare("ALTER TABLE shipsite_contact_messages RENAME TO shipsite_contact_messages_legacy"),
    create,
    db.prepare(`INSERT INTO shipsite_contact_messages (id, path, payload, created_at)
      SELECT id, '/contact/', json_object('name', '', 'email', email, 'message', message, 'topic', topic), created_at
      FROM shipsite_contact_messages_legacy`),
    db.prepare("DROP INDEX IF EXISTS idx_contact_time"),
    index,
  ]);
}

async function contactRoute(request, env) {
  const body = (await readBody(request)) ?? {};
  const topic = typeof body.topic === "string" ? body.topic.slice(0, 200) : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !message || message.length > 20000) {
    return json({ error: "validation_failed" }, 400);
  }
  if (!env.DB) {
    // The site's message storage is not provisioned yet; say so plainly
    // instead of pretending the message was kept.
    return json(
      {
        error: "storage_unavailable",
        message: "The message was not stored: this site's message storage is not connected yet. Please try again later.",
      },
      503
    );
  }
  const now = Date.now();
  const hourAgo = new Date(now - 3600_000).toISOString();
  const id = "msg_" + Array.from(crypto.getRandomValues(new Uint8Array(8)), byte => byte.toString(16).padStart(2, "0")).join("");
  const payload = JSON.stringify({ name, email, message, ...(topic ? { topic } : {}) });
  try {
    await ensureContactTable(env.DB);
    // Count and insert together so simultaneous sends cannot exceed the limit.
    const result = await env.DB.prepare(`INSERT INTO shipsite_contact_messages (id, path, payload, created_at)
      SELECT ?, '/contact/', ?, ? WHERE (
        SELECT COUNT(*) FROM shipsite_contact_messages
        WHERE created_at >= ? AND CASE WHEN json_valid(payload) THEN json_extract(payload, '$.email') END = ?
      ) < 5`)
      .bind(id, payload, new Date(now).toISOString(), hourAgo, email)
      .run();
    if (!result.success || result.meta?.changes == null) throw new Error("Contact write not confirmed");
    if (result.meta.changes === 0) return json({ error: "rate_limited", message: "Too many messages from this address in the last hour. Please try again later." }, 429);
    return json({ stored: true });
  } catch {
    return json({ error: "storage_unavailable" }, 503);
  }
}

const serverOnlyEvents = new Set([
  "purchase", "refund", "paid_task", "checkout_started", "checkout_completed",
  "checkout_expired", "payment_failed",
]);

async function eventsRoute(request) {
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  const event = await readBody(request);
  if (typeof event?.name !== "string" || !event.name.trim() || serverOnlyEvents.has(event.name)) {
    return json({ error: "invalid_event" }, 400);
  }
  // No authorized event store is bound. Never acknowledge an unwritten event.
  return json({ error: "event_storage_unavailable" }, 503);
}

export async function handleShipsiteApi(request, env, ctx) {
  const url = new URL(request.url);
  const path = url.pathname;
  if (!path.startsWith("/api/")) return null;
  if (path.startsWith("/api/auth/")) return handleShipsiteAuth(request, env);
  if (path === "/api/_site/events") return eventsRoute(request);
  if (path === "/api/_site/contact") {
    if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
    return contactRoute(request, env);
  }
  if (path.startsWith("/api/pay/")) return payRoute(request, env, url);
  if (path.startsWith("/api/usage/")) return usageRoute(request, env, url);
  return json({ error: "not_found" }, 404);
}
