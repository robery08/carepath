import { json, requireAdmin } from "../../lib/admin-auth.js";

const validStatuses = new Set(["draft", "published", "archived"]);
const validKinds = new Set(["medicine", "condition", "self-care"]);

function validItem(item) {
  if (!item || typeof item !== "object" || Array.isArray(item)) return false;
  if (typeof item.id !== "string" || item.id.length > 120) return false;
  if (!validKinds.has(item.kind) || !validStatuses.has(item.status)) return false;
  if (typeof item.title !== "string" || item.title.trim().length < 1 || item.title.length > 90) return false;
  if (typeof item.sourceUrl !== "string") return false;
  try { if (new URL(item.sourceUrl).protocol !== "https:") return false; } catch { return false; }
  return ["keywords", "pointsEn", "pointsKn"].every((key) => Array.isArray(item[key]) && item[key].length <= 40)
    && ["purposeEn", "purposeKn", "summaryEn", "summaryKn", "sourceName"].every((key) => typeof item[key] === "string" && item[key].length <= 2000);
}

export async function onRequestGet(context) {
  const auth = await requireAdmin(context.request, context.env);
  if (auth.response) return auth.response;
  try {
    const [contentResult, auditResult] = await Promise.all([
      auth.db.prepare("SELECT content_json FROM care_content ORDER BY updated_at DESC").all(),
      auth.db.prepare("SELECT id, action, content_title AS contentTitle, revision, at, actor_email AS actor, snapshot_json FROM care_admin_audit ORDER BY at DESC LIMIT 50").all(),
    ]);
    const items = (contentResult.results || []).map((row) => JSON.parse(row.content_json));
    const history = (auditResult.results || []).map((row) => ({ ...row, snapshot: JSON.parse(row.snapshot_json) }));
    return json({ user: auth.user, items, history });
  } catch {
    return json({ error: "admin_storage_unavailable" }, 503);
  }
}

export async function onRequestPut(context) {
  const auth = await requireAdmin(context.request, context.env);
  if (auth.response) return auth.response;
  let body;
  try {
    const text = await context.request.text();
    if (text.length > 1_000_000) return json({ error: "request_too_large" }, 413);
    body = JSON.parse(text);
  } catch { return json({ error: "invalid_json" }, 400); }

  const { items, action, contentTitle, revision } = body || {};
  if (!Array.isArray(items) || items.length > 500 || !items.every(validItem)) return json({ error: "invalid_content" }, 400);
  if (new Set(items.map((item) => item.id)).size !== items.length) return json({ error: "duplicate_content_id" }, 400);
  if (!["published", "updated", "archived", "rollback"].includes(action) || typeof contentTitle !== "string" || contentTitle.length > 120 || !Number.isInteger(revision)) {
    return json({ error: "invalid_change" }, 400);
  }
  if (auth.user.role !== "owner") return json({ error: "owner_approval_required" }, 403);

  const now = new Date().toISOString();
  const publishedSnapshot = items.filter((item) => item.status === "published");
  const statements = [
    ...items.map((item) => auth.db.prepare(
      "INSERT INTO care_content (id, status, updated_at, content_json) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET status = excluded.status, updated_at = excluded.updated_at, content_json = excluded.content_json"
    ).bind(item.id, item.status, item.updatedAt || now, JSON.stringify(item))),
    auth.db.prepare("INSERT INTO care_admin_audit (id, action, content_title, revision, at, actor_email, snapshot_json) VALUES (?, ?, ?, ?, ?, ?, ?)")
      .bind(crypto.randomUUID(), action, contentTitle, revision, now, auth.user.email, JSON.stringify(publishedSnapshot)),
  ];
  try {
    await auth.db.batch(statements);
    return json({ ok: true, user: auth.user, at: now });
  } catch {
    return json({ error: "admin_save_failed" }, 503);
  }
}

export async function onRequest(context) {
  if (context.request.method === "GET") return onRequestGet(context);
  if (context.request.method === "PUT") return onRequestPut(context);
  if (context.request.method === "OPTIONS") return new Response(null, { status: 204, headers: { "allow": "GET, PUT, OPTIONS" } });
  return json({ error: "method_not_allowed" }, 405);
}
