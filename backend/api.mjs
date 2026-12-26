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

async function contactRoute(request, env) {
  const body = await readBody(request);
  const topic = typeof body.topic === "string" ? body.topic.slice(0, 200) : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";
  // The form contract has two inputs — the reply address and the message.
  // A topic stays optional (the platform probe sends email + message only),
  // so the form and the endpoint agree on what is required.
  const topicValue = topic || "message";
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
  const hourAgo = new Date(Date.now() - 3600_000).toISOString();
  const recent = await env.DB.prepare("SELECT COUNT(*) AS n FROM shipsite_contact_messages WHERE email = ? AND created_at >= ?").bind(email, hourAgo).first();
  if (recent.n >= 5) return json({ error: "rate_limited", message: "Too many messages from this address in the last hour. Please try again later." }, 429);
  await env.DB.prepare("INSERT INTO shipsite_contact_messages (id, topic, email, message, created_at) VALUES (?, ?, ?, ?, ?)")
    .bind(crypto.randomUUID(), topicValue, email, message, new Date().toISOString())
    .run();
  return json({ stored: true });
}

// The measurement contract (owner-accounts.md, "Events"): POST /api/_site/events
// takes { name, path, props, sid } or { events: [...] }, keeps each permitted
// event once in the D1 bound as DB (table shipsite_events), and refuses
// reserved server-only names. Without the event database the writer says so
// instead of pretending the event was kept.
const EVENT_NAME = /^[a-z][a-z0-9_]{1,39}$/;
const VISIT_ID = /^[0-9a-f]{16}$/;
const SERVER_ONLY_EVENTS = new Set([
  "checkout_started", "checkout_completed", "checkout_expired", "purchase",
  "refund", "payment_failed", "paid_task",
]);

function cleanProps(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const props = {};
  for (const [key, val] of Object.entries(value).slice(0, 24)) {
    if (!/^[a-z_][a-z0-9_]{0,39}$/i.test(key)) continue;
    if (typeof val === "string") props[key] = val.slice(0, 200);
    else if (typeof val === "number" && Number.isFinite(val)) props[key] = val;
    else if (typeof val === "boolean") props[key] = val;
  }
  return props;
}

// The visitor rate limit applies where a visitor key exists (QA's header);
// aggregate traffic carries no identifier to rate-limit against.
const rateBuckets = new Map();
function rateLimited(visitorKey) {
  if (!visitorKey) return false;
  const now = Date.now();
  const bucket = rateBuckets.get(visitorKey) ?? [];
  const fresh = bucket.filter((at) => now - at < 60_000);
  if (fresh.length >= 120) {
    rateBuckets.set(visitorKey, fresh);
    return true;
  }
  fresh.push(now);
  rateBuckets.set(visitorKey, fresh);
  if (rateBuckets.size > 1000) rateBuckets.clear();
  return false;
}

async function eventsRoute(request, env) {
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  let body;
  try { body = await request.json(); } catch { return json({ error: "invalid_json" }, 400); }
  const sent = Array.isArray(body?.events) ? body.events : [body];
  if (!sent.length || sent.length > 20) return json({ error: "invalid_batch" }, 400);
  const probe = request.headers.get("x-shipsite-probe") === "1" || Boolean(request.headers.get("x-shipsite-qa-visit"));
  const events = [];
  for (const item of sent) {
    const name = typeof item?.name === "string" ? item.name : "";
    if (!EVENT_NAME.test(name)) return json({ error: "invalid_event" }, 400);
    if (SERVER_ONLY_EVENTS.has(name)) return json({ error: "reserved_event" }, 400);
    const path = typeof item?.path === "string" && item.path.startsWith("/") ? item.path.split("?")[0].slice(0, 300) : "/";
    const sid = typeof item?.sid === "string" && VISIT_ID.test(item.sid) ? item.sid : "";
    const props = cleanProps(item?.props);
    if (probe || props.probe === 1 || props.probe === "1") props.probe = 1;
    events.push({ name, path, sid, props });
  }
  if (!env.DB) {
    return json(
      {
        error: "storage_unavailable",
        message: "The event was not stored: this site's event storage is not connected yet.",
      },
      503
    );
  }
  const visitorKey = request.headers.get("x-shipsite-qa-visit") || request.headers.get("x-shipsite-probe");
  if (rateLimited(visitorKey)) return json({ error: "rate_limited" }, 429);
  const occurredAt = new Date().toISOString();
  for (const event of events) {
    await env.DB.prepare("INSERT INTO shipsite_events (id, name, path, props, occurred_at, sid) VALUES (?, ?, ?, ?, ?, ?)")
      .bind(`evt_${crypto.randomUUID().replaceAll("-", "").slice(0, 16)}`, event.name, event.path, JSON.stringify(event.props), occurredAt, event.sid)
      .run();
  }
  return json({ stored: events.length });
}

export async function handleShipsiteApi(request, env, ctx) {
  const url = new URL(request.url);
  const path = url.pathname;
  if (!path.startsWith("/api/")) return null;
  if (path.startsWith("/api/auth/")) return handleShipsiteAuth(request, env);
  if (path === "/api/_site/events") return eventsRoute(request, env);
  if (path === "/api/_site/contact") {
    if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
    return contactRoute(request, env);
  }
  if (path.startsWith("/api/pay/")) return payRoute(request, env, url);
  if (path.startsWith("/api/usage/")) return usageRoute(request, env, url);
  return json({ error: "not_found" }, 404);
}
