import { createHash, createHmac, timingSafeEqual } from "node:crypto";

// Signed, httpOnly session cookie set after a verified Telegram login (Mini App initData or Login Widget).
// It carries only the Telegram user id; the player row is looked up (and must be active) on every request.
export const SESSION_COOKIE = "sbd_tg";
export const SESSION_TTL_SEC = 30 * 24 * 60 * 60;

type Payload = { tg: number; exp: number };

// SESSION_SECRET if set, otherwise derived from the bot token (so it is stable across serverless instances).
function secret(): string | null {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  const bot = process.env.TELEGRAM_BOT_TOKEN;
  return bot ? createHash("sha256").update(`sbd-session:${bot}`).digest("hex") : null;
}

const mac = (key: string, body: string) => createHmac("sha256", key).update(body).digest("base64url");

export function sealSession(telegramId: number): string | null {
  const key = secret();
  if (!key) return null;
  const payload: Payload = { tg: telegramId, exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SEC };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${mac(key, body)}`;
}

export function openSession(value: string | undefined | null): number | null {
  const key = secret();
  if (!key || !value) return null;
  const [body, sig] = value.split(".");
  if (!body || !sig) return null;
  const a = Buffer.from(sig);
  const b = Buffer.from(mac(key, body));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const p = JSON.parse(Buffer.from(body, "base64url").toString()) as Payload;
    if (!Number.isSafeInteger(p.tg) || typeof p.exp !== "number" || p.exp < Date.now() / 1000) return null;
    return p.tg;
  } catch {
    return null;
  }
}

export function sessionFromRequest(req: Request): number | null {
  const raw = req.headers.get("cookie") ?? "";
  for (const part of raw.split(";")) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i).trim() === SESSION_COOKIE) return openSession(decodeURIComponent(part.slice(i + 1).trim()));
  }
  return null;
}

export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: SESSION_TTL_SEC,
};
