import { json } from "../lib/admin-auth.js";

export async function onRequestGet({ env }) {
  if (!env.CARE_DB) return json({ error: "settings_not_configured" }, 503);
  try {
    const row = await env.CARE_DB.prepare("SELECT value_json FROM care_app_settings WHERE setting_key = 'app_shell'").first();
    return json(row ? JSON.parse(row.value_json) : { homeTitle: "", homeSubtitle: "", hiddenTools: [] });
  } catch {
    return json({ error: "settings_unavailable" }, 503);
  }
}

export async function onRequest(context) {
  if (context.request.method === "GET") return onRequestGet(context);
  return json({ error: "method_not_allowed" }, 405);
}
