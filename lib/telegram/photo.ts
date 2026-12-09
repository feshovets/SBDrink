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
  const ok = h === "t.me" || h.endsWith(".telegram.org") || h.endsWith(".telegram-cdn.org");
  return ok ? u : null;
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
      const contentType = (res.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
      const ext = EXT[contentType];
      if (!ext) return null;
      const len = Number(res.headers.get("content-length") ?? 0);
      if (len > MAX_BYTES) return null;
      const bytes = await readCapped(res);
      return bytes && bytes.byteLength > 0 ? { bytes, contentType, ext } : null;
    }
    return null;
  } catch {
    return null;
  }
}
