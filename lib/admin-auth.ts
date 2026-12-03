// Admin sign-in: one shared password (ADMIN_PASSWORD). The session cookie holds an
// HMAC of it, keyed with ADMIN_SECRET, so changing either signs everyone out.
// Works in both the edge middleware and Node, using Web Crypto.

export const ADMIN_COOKIE = "s1_admin";
export const ADMIN_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

export async function adminToken(): Promise<string | null> {
  const password = process.env.ADMIN_PASSWORD;
  const secret = process.env.ADMIN_SECRET;
  if (!password || !secret) return null;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(`studio1-admin:${password}`));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, "0")).join("");
}

export function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function isAdminToken(value: string | undefined) {
  const expected = await adminToken();
  return Boolean(value && expected && safeEqual(value, expected));
}
