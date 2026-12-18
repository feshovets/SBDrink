import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

// Hidden admin entry, three signed steps (all HMAC-signed, so nothing can be forged without the secret):
//   1. "start"   - issued when a logo hold begins (bound to the player, carries the server's timestamp)
//   2. "ticket"  - issued on claim, only if the server measured a real ~2 s hold; single use, 30 s, same player
//   3. "session" - cookie handed out when the ticket is redeemed at /api/admin-enter; gates /admin in proxy.ts
// ADMIN_KEY_SECRET if set, else derived from the bot token: it must be the same in every serverless function
// (proxy, admin-key, admin-enter), or a key issued by one is rejected by the next. Random only in local dev.
type Kind = "start" | "ticket" | "session";
type Payload = { p: string; t: number; exp: number; n: string };

const g = globalThis as unknown as { __sbdSecret?: string; __sbdUsed?: Map<string, number>; __sbdHits?: Map<string, number[]> };
const secret = () =>
  process.env.ADMIN_KEY_SECRET ??
  (process.env.TELEGRAM_BOT_TOKEN
    ? createHash("sha256").update(`sbd-admin:${process.env.TELEGRAM_BOT_TOKEN}`).digest("hex")
    : (g.__sbdSecret ??= randomBytes(32).toString("hex")));
const mac = (kind: Kind, body: string) => createHmac("sha256", secret()).update(`${kind}.${body}`).digest("base64url");

export const ADMIN_COOKIE = "sbd_admin";
export const HOLD_MIN_MS = 1500; // server-measured time between "start" and "claim"
export const START_TTL_MS = 20_000;
export const TICKET_TTL_MS = 30_000;
export const SESSION_TTL_MS = 2 * 60 * 60 * 1000;

export function seal(kind: Kind, player: string, ttl: number): string {
  const payload: Payload = { p: player, t: Date.now(), exp: Date.now() + ttl, n: randomBytes(9).toString("base64url") };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${mac(kind, body)}`;
}

export function open(kind: Kind, value: string | undefined | null): Payload | null {
  if (!value) return null;
  const [body, sig] = value.split(".");
  if (!body || !sig) return null;
  const a = Buffer.from(sig);
  const b = Buffer.from(mac(kind, body));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const p = JSON.parse(Buffer.from(body, "base64url").toString()) as Payload;
    return typeof p.exp === "number" && p.exp >= Date.now() ? p : null;
  } catch {
    return null;
  }
}

// A ticket can be redeemed exactly once.
export function consume(p: Payload): boolean {
  const used = (g.__sbdUsed ??= new Map<string, number>());
  const now = Date.now();
  for (const [k, exp] of used) if (exp < now) used.delete(k);
  if (used.has(p.n)) return false;
  used.set(p.n, p.exp);
  return true;
}

// At most `max` attempts per player per minute.
export function allow(player: string, max = 4): boolean {
  const hits = (g.__sbdHits ??= new Map<string, number[]>());
  const now = Date.now();
  const recent = (hits.get(player) ?? []).filter((t) => now - t < 60_000);
  if (recent.length >= max) return false;
  hits.set(player, [...recent, now]);
  return true;
}
