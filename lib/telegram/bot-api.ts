import { timingSafeEqual } from "node:crypto";

// Minimal Telegram Bot API client (server only). The token never leaves the server and is never logged.
export async function botApi<T = unknown>(method: string, body: Record<string, unknown>): Promise<{ ok: boolean; result?: T; description?: string }> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return { ok: false, description: "TELEGRAM_BOT_TOKEN not set" };
  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
    });
    return await r.json();
  } catch {
    return { ok: false, description: "request failed" };
  }
}

// TELEGRAM_WEBHOOK_SECRET: a random string you pick (A-Z, a-z, 0-9, _ and -, 16 to 256 characters).
// Telegram echoes it in X-Telegram-Bot-Api-Secret-Token on every webhook call, and /api/telegram/setup asks for it.
export function webhookSecret(): string | null {
  const s = process.env.TELEGRAM_WEBHOOK_SECRET?.trim();
  return s && /^[A-Za-z0-9_-]{16,256}$/.test(s) ? s : null;
}

export function sameSecret(given: string | null): boolean {
  const s = webhookSecret();
  if (!s || !given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(s);
  return a.length === b.length && timingSafeEqual(a, b);
}

export const openAppButton = (origin: string, text = "Відкрити таблицю 🍸") => ({
  text,
  web_app: { url: `${origin}/` },
});
