// Einfacher Passwortschutz für eine Person: Nach dem Login wird ein signiertes Cookie gesetzt.
// Läuft in der Middleware (Edge Runtime), daher nur Web Crypto, kein Node-"crypto".

export const SESSION_COOKIE = "put_session";
export const SESSION_DAYS = 90;

const enc = new TextEncoder();

async function hmac(secret: string, data: string) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(data));
  // base64url ohne Node-Buffer (Edge Runtime)
  return btoa(String.fromCharCode(...new Uint8Array(sig))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET fehlt oder ist kürzer als 32 Zeichen.");
  return s;
}

/** Erzeugt den Cookie-Wert "<ablaufzeit>.<signatur>". */
export async function createSession() {
  const expires = Date.now() + SESSION_DAYS * 86_400_000;
  return `${expires}.${await hmac(secret(), String(expires))}`;
}

export async function verifySession(value: string | undefined) {
  if (!value) return false;
  const [expires, sig] = value.split(".");
  if (!expires || !sig || Number(expires) < Date.now()) return false;
  return safeEqual(sig, await hmac(secret(), expires));
}

/** Vergleich in konstanter Zeit, damit man das Passwort nicht über Antwortzeiten erraten kann. */
export function safeEqual(a: string, b: string) {
  const x = enc.encode(a);
  const y = enc.encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}
