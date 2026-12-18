const MAX_BYTES = 1_000_000;
const TIMEOUT_MS = 5000;
const MAX_REDIRECTS = 3;
// SVG can carry script and the bucket is public, so only raster formats are mirrored.
const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" };

export function isAllowedPhotoUrl(raw: string): URL | null {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return null;
  }
  if (u.protocol !== "https:" || u.username || u.password || u.port) return null;
  const h = u.hostname.toLowerCase();
  // t.me/i/userpic/... redirects to Telegram's CDN (cdn*.telesco.pe); Bot API files come from api.telegram.org.
  const ok = h === "t.me" || h.endsWith(".telegram.org") || h.endsWith(".telegram-cdn.org") || h.endsWith(".telesco.pe");
  return ok ? u : null;
}

// Raster formats only, recognised by their magic bytes.
function sniffImage(b: Uint8Array): string | null {
  const at = (i: number, ...v: number[]) => v.every((x, k) => b[i + k] === x);
  if (at(0, 0xff, 0xd8, 0xff)) return "image/jpeg";
  if (at(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return "image/png";
  if (at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50)) return "image/webp";
  if (at(0, 0x47, 0x49, 0x46, 0x38)) return "image/gif";
  return null;
}

async function readCapped(res: Response): Promise<Uint8Array | null> {
  if (!res.body) return null;
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BYTES) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const out = new Uint8Array(total);
  let off = 0;
  for (const c of chunks) {
    out.set(c, off);
    off += c.byteLength;
  }
  return out;
}

// Returns null on any problem: a missing avatar must never block login.
export async function fetchTelegramPhoto(photoUrl: string): Promise<{ bytes: Uint8Array; contentType: string; ext: string } | null> {
  try {
    const signal = AbortSignal.timeout(TIMEOUT_MS);
    let url = isAllowedPhotoUrl(photoUrl);
    for (let hop = 0; url && hop <= MAX_REDIRECTS; hop++) {
      const res = await fetch(url, { redirect: "manual", signal });
      if (res.status >= 300 && res.status < 400) {
        const loc = res.headers.get("location");
        await res.body?.cancel();
        url = loc ? isAllowedPhotoUrl(new URL(loc, url).toString()) : null;
        continue;
      }
      if (!res.ok) return null;
      const len = Number(res.headers.get("content-length") ?? 0);
      if (len > MAX_BYTES) return null;
      const bytes = await readCapped(res);
      if (!bytes || bytes.byteLength === 0) return null;
      // Trust the bytes, not the header: Bot API file downloads may come as application/octet-stream.
      const contentType = sniffImage(bytes);
      return contentType ? { bytes, contentType, ext: EXT[contentType] } : null;
    }
    return null;
  } catch {
    return null;
  }
}

type PhotoSize = { file_id: string; width: number; height: number };

// The user's current profile photo through the bot (works whenever their privacy settings let bots see it),
// as a download URL. That URL contains the bot token: pass it straight to fetchTelegramPhoto, never log it.
export async function botProfilePhotoUrl(userId: number): Promise<string | null> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return null;
  const call = async <T>(method: string, body: Record<string, unknown>): Promise<T | null> => {
    try {
      const r = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      const j = (await r.json()) as { ok: boolean; result?: T };
      return j.ok && j.result !== undefined ? j.result : null;
    } catch {
      return null;
    }
  };
  const photos = await call<{ photos: PhotoSize[][] }>("getUserProfilePhotos", { user_id: userId, limit: 1 });
  const sizes = photos?.photos?.[0];
  if (!sizes?.length) return null;
  // Smallest size that is still at least 320 px (avatars show at up to 72 px), else the largest there is.
  const sorted = [...sizes].sort((a, b) => a.width - b.width);
  const pick = sorted.find((s) => s.width >= 320) ?? sorted[sorted.length - 1];
  const file = await call<{ file_path?: string }>("getFile", { file_id: pick.file_id });
  return file?.file_path ? `https://api.telegram.org/file/bot${token}/${file.file_path}` : null;
}
