export const SEVEN_DAYS_SECONDS = 7 * 24 * 60 * 60;
export const SEVEN_DAYS_MS = SEVEN_DAYS_SECONDS * 1000;

export function escapeHtml(str = "") {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function isValidHttpUrl(raw) {
  try {
    const u = new URL((raw || "").trim());
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

export function randomSlug(len = 6) {
  const chars =
    "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-";
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < len; i++) {
    out += chars[bytes[i] % chars.length];
  }
  return out;
}

export function getDayKey(date = new Date()) {
  const wib = new Date(date.getTime() + 7 * 60 * 60 * 1000);
  return wib.toISOString().slice(0, 10);
}

export function filterArchiveEntries(entries, nowMs) {
  const cutoffMs = nowMs - SEVEN_DAYS_MS;
  return entries.filter(
    (entry) => new Date(entry.created_at).getTime() >= cutoffMs,
  );
}

export async function loadItemsBySlugs(env, slugs) {
  const items = [];
  for (const slug of slugs) {
    const raw = await env.LINKS_KV.get(`link:${slug}`);
    if (raw) {
      items.push({ slug, ...JSON.parse(raw) });
    }
  }
  return items;
}
