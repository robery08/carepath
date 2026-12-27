import { json, requireAdmin } from "../../lib/admin-auth.js";

const allowedTools = new Set([
  "Care Threads", "ASK CARE CONNECTED", "Care Guide", "Symptom Guide", "Official Sources",
  "My Medicines", "Medicine Passport", "Scan & Upload", "Safety Check", "Medication Changes",
  "Health Tracker", "Health Timeline", "Health Calendar", "Health Map", "Tests & Reports",
  "Visit Prep", "Care Circle", "Safety Alerts", "Learn",
]);

function validConfig(value) {
  return value && typeof value === "object" && !Array.isArray(value)
    && typeof value.homeTitle === "string" && value.homeTitle.length <= 100
    && typeof value.homeSubtitle === "string" && value.homeSubtitle.length <= 220
    && Array.isArray(value.hiddenTools) && value.hiddenTools.length <= allowedTools.size
    && value.hiddenTools.every((tool) => typeof tool === "string" && allowedTools.has(tool))
    && new Set(value.hiddenTools).size === value.hiddenTools.length;
}

export async function onRequestGet(context) {
  const auth = await requireAdmin(context.request, context.env);
  if (auth.response) return auth.response;
  try {
    const row = await auth.db.prepare("SELECT value_json FROM care_app_settings WHERE setting_key = 'app_shell'").first();
    return json({ user: auth.user, config: row ? JSON.parse(row.value_json) : { homeTitle: "", homeSubtitle: "", hiddenTools: [] } });
  } catch {
    return json({ error: "owner_settings_unavailable" }, 503);
  }
}

export async function onRequestPut(context) {
  const auth = await requireAdmin(context.request, context.env);
  if (auth.response) return auth.response;
  if (auth.user.role !== "owner") return json({ error: "owner_approval_required" }, 403);
  let value;
  try {
    const text = await context.request.text();
    if (text.length > 20_000) return json({ error: "request_too_large" }, 413);
    value = JSON.parse(text);
  } catch {
    return json({ error: "invalid_json" }, 400);
  }
  if (!validConfig(value)) return json({ error: "invalid_settings" }, 400);
  const now = new Date().toISOString();
  try {
    await auth.db.prepare("INSERT INTO care_app_settings (setting_key, value_json, updated_at, updated_by) VALUES ('app_shell', ?, ?, ?) ON CONFLICT(setting_key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at, updated_by = excluded.updated_by")
      .bind(JSON.stringify(value), now, auth.user.email).run();
    return json({ ok: true, config: value, updatedAt: now });
  } catch {
    return json({ error: "owner_settings_save_failed" }, 503);
  }
}

export async function onRequest(context) {
  if (context.request.method === "GET") return onRequestGet(context);
  if (context.request.method === "PUT") return onRequestPut(context);
  return json({ error: "method_not_allowed" }, 405);
}
