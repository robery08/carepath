const encoder = new TextEncoder();

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

function decodePart(value) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - normalized.length % 4) % 4);
  return Uint8Array.from(atob(padded), (character) => character.charCodeAt(0));
}

export async function requireAdmin(request, env) {
  const teamDomain = String(env.ACCESS_TEAM_DOMAIN || "").replace(/\/$/, "");
  const audience = String(env.ACCESS_AUD || "");
  const owner = String(env.ADMIN_OWNER_EMAIL || "").trim().toLowerCase();
  const reviewers = String(env.ADMIN_REVIEWER_EMAILS || "").split(",").map((value) => value.trim().toLowerCase()).filter(Boolean).slice(0, 2);
  if (!teamDomain || !audience || !owner || !env.CARE_DB) {
    return { response: json({ error: "admin_not_configured" }, 503) };
  }

  const token = request.headers.get("cf-access-jwt-assertion");
  if (!token) return { response: json({ error: "access_required" }, 401) };
  const parts = token.split(".");
  if (parts.length !== 3) return { response: json({ error: "invalid_access_token" }, 401) };

  try {
    const header = JSON.parse(new TextDecoder().decode(decodePart(parts[0])));
    const claims = JSON.parse(new TextDecoder().decode(decodePart(parts[1])));
    if (header.alg !== "RS256" || typeof header.kid !== "string") throw new Error("invalid token header");
    const jwksResponse = await fetch(teamDomain + "/cdn-cgi/access/certs", { headers: { accept: "application/json" } });
    if (!jwksResponse.ok) throw new Error("Access key lookup failed");
    const jwks = await jwksResponse.json();
    const key = Array.isArray(jwks.keys) ? jwks.keys.find((candidate) => candidate.kid === header.kid && candidate.kty === "RSA") : null;
    if (!key) throw new Error("unknown Access key");
    const cryptoKey = await crypto.subtle.importKey("jwk", key, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    const signed = encoder.encode(parts[0] + "." + parts[1]);
    const validSignature = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", cryptoKey, decodePart(parts[2]), signed);
    const now = Math.floor(Date.now() / 1000);
    const aud = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
    if (!validSignature || claims.iss !== teamDomain || !aud.includes(audience) || !Number.isFinite(claims.exp) || claims.exp <= now || (claims.nbf && claims.nbf > now)) {
      throw new Error("Access token claims are invalid");
    }
    const email = typeof claims.email === "string" ? claims.email.trim().toLowerCase() : "";
    if (!email || (email !== owner && !reviewers.includes(email))) {
      return { response: json({ error: "admin_not_allowed" }, 403) };
    }
    return { user: { email, role: email === owner ? "owner" : "reviewer" }, db: env.CARE_DB };
  } catch {
    return { response: json({ error: "access_validation_failed" }, 401) };
  }
}

export { json };
