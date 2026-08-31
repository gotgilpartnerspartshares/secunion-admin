/**
 * Minimal signed-cookie session, no DB / no user table (FR-605, FR-605-scale
 * is just 2~3 admins). One shared ADMIN_PASSWORD gates login; the cookie is
 * an HMAC-signed expiry so it can't be forged without ADMIN_SESSION_SECRET.
 * Uses Web Crypto only so it works in both the Node and Edge runtimes.
 */

export const SESSION_COOKIE = "secu_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12h

function toBase64Url(bytes: ArrayBuffer | Uint8Array): string {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let str = "";
  for (const b of arr) str += String.fromCharCode(b);
  return btoa(str).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(b64url: string): ArrayBuffer {
  const b64 = b64url.replace(/-/g, "+").replace(/_/g, "/");
  const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
  const str = atob(padded);
  const arr = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) arr[i] = str.charCodeAt(i);
  return arr.buffer;
}

async function getKey(secret: string) {
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

export async function createSessionToken(secret: string): Promise<string> {
  const expiresAt = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const payload = toBase64Url(new TextEncoder().encode(String(expiresAt)));
  const key = await getKey(secret);
  const sig = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(payload)
  );
  return `${payload}.${toBase64Url(sig)}`;
}

export async function verifySessionToken(
  token: string | undefined,
  secret: string
): Promise<boolean> {
  if (!token) return false;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return false;

  const key = await getKey(secret);
  const valid = await crypto.subtle.verify(
    "HMAC",
    key,
    fromBase64Url(sig),
    new TextEncoder().encode(payload)
  );
  if (!valid) return false;

  const expiresAt = Number(new TextDecoder().decode(fromBase64Url(payload)));
  return Number.isFinite(expiresAt) && expiresAt > Date.now() / 1000;
}

export const SESSION_MAX_AGE = SESSION_TTL_SECONDS;
