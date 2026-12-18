import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export type TelegramUser = {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
  language_code?: string;
};

export type VerifyResult =
  | { ok: true; user: TelegramUser; authDate: number }
  | { ok: false; reason: "malformed" | "missing_hash" | "bad_hash" | "missing_auth_date" | "expired" | "bad_user" };

const MAX_FUTURE_SKEW_SEC = 300;

function parseUser(raw: string | null): TelegramUser | null {
  if (!raw) return null;
  let u: unknown;
  try {
    u = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof u !== "object" || u === null) return null;
  const o = u as Record<string, unknown>;
  if (typeof o.id !== "number" || !Number.isSafeInteger(o.id) || typeof o.first_name !== "string") return null;
  const str = (v: unknown) => (typeof v === "string" ? v : undefined);
  return {
    id: o.id,
    first_name: o.first_name,
    last_name: str(o.last_name),
    username: str(o.username),
    photo_url: str(o.photo_url),
    language_code: str(o.language_code),
  };
}

export function verifyInitData(
  initData: string,
  botToken: string,
  opts: { maxAgeSec?: number; now?: number } = {},
): VerifyResult {
  const maxAgeSec = opts.maxAgeSec ?? 86400;
  const nowSec = Math.floor((opts.now ?? Date.now()) / 1000);
  if (typeof initData !== "string" || !initData || typeof botToken !== "string" || !botToken) {
    return { ok: false, reason: "malformed" };
  }

  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash) return { ok: false, reason: "missing_hash" };
  params.delete("hash");

  const dataCheckString = [...params.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([k, v]) => `${k}=${v}`)
    .join("\n");
  const secret = createHmac("sha256", "WebAppData").update(botToken).digest();
  const expected = createHmac("sha256", secret).update(dataCheckString).digest();

  // Buffer.from silently drops invalid hex, so the length checks also reject non-hex input.
  const given = Buffer.from(hash, "hex");
  if (hash.length !== expected.length * 2 || given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return { ok: false, reason: "bad_hash" };
  }

  const authRaw = params.get("auth_date");
  const authDate = authRaw && /^\d+$/.test(authRaw) ? Number(authRaw) : NaN;
  if (!Number.isSafeInteger(authDate)) return { ok: false, reason: "missing_auth_date" };
  if (nowSec - authDate > maxAgeSec || authDate - nowSec > MAX_FUTURE_SKEW_SEC) {
    return { ok: false, reason: "expired" };
  }

  const user = parseUser(params.get("user"));
  if (!user) return { ok: false, reason: "bad_user" };
  return { ok: true, user, authDate };
}

const WIDGET_FIELDS = new Set(["id", "first_name", "last_name", "username", "photo_url", "auth_date"]);

// Telegram Login Widget (browser sign-in): https://core.telegram.org/widgets/login#checking-authorization
// Unlike Mini App initData, the secret is SHA256(bot_token) and the user fields are flat query params.
export function verifyLoginWidget(
  query: URLSearchParams,
  botToken: string,
  opts: { maxAgeSec?: number; now?: number } = {},
): VerifyResult {
  const maxAgeSec = opts.maxAgeSec ?? 86400;
  const nowSec = Math.floor((opts.now ?? Date.now()) / 1000);
  if (typeof botToken !== "string" || !botToken) return { ok: false, reason: "malformed" };

  const hash = query.get("hash");
  if (!hash) return { ok: false, reason: "missing_hash" };
  // Only Telegram's own fields are signed; anything else in the URL is ignored, not trusted.
  const fields = [...query.entries()].filter(([k]) => WIDGET_FIELDS.has(k));
  const dataCheckString = fields
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([k, v]) => `${k}=${v}`)
    .join("\n");
  const secret = createHash("sha256").update(botToken).digest();
  const expected = createHmac("sha256", secret).update(dataCheckString).digest();

  const given = Buffer.from(hash, "hex");
  if (hash.length !== expected.length * 2 || given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return { ok: false, reason: "bad_hash" };
  }

  const authRaw = query.get("auth_date");
  const authDate = authRaw && /^\d+$/.test(authRaw) ? Number(authRaw) : NaN;
  if (!Number.isSafeInteger(authDate)) return { ok: false, reason: "missing_auth_date" };
  if (nowSec - authDate > maxAgeSec || authDate - nowSec > MAX_FUTURE_SKEW_SEC) {
    return { ok: false, reason: "expired" };
  }

  const o = Object.fromEntries(fields);
  const id = o.id && /^\d+$/.test(o.id) ? Number(o.id) : NaN;
  if (!Number.isSafeInteger(id) || !o.first_name) return { ok: false, reason: "bad_user" };
  return {
    ok: true,
    authDate,
    user: { id, first_name: o.first_name, last_name: o.last_name, username: o.username, photo_url: o.photo_url },
  };
}
