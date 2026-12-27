import { json } from "../lib/admin-auth.js";

export async function onRequestGet({ env }) {
  if (!env.CARE_DB) return json({ error: "content_service_not_configured" }, 503);
  try {
    const result = await env.CARE_DB.prepare(
      "SELECT content_json FROM care_content WHERE status = 'published' ORDER BY updated_at DESC"
    ).all();
    const items = (result.results || []).map((row) => JSON.parse(row.content_json));
    return json({ items }, 200);
  } catch {
    return json({ error: "content_unavailable" }, 503);
  }
}

export async function onRequest(context) {
  if (context.request.method !== "GET") return json({ error: "method_not_allowed" }, 405);
  return onRequestGet(context);
}
