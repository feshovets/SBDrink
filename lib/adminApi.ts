"use client";

// Client side of /api/admin: identifies with Mini App initData when inside Telegram, else the session cookie.
export function adminHeaders(initData: string, json = true): Record<string, string> {
  const h: Record<string, string> = json ? { "Content-Type": "application/json" } : {};
  if (initData) h.Authorization = `tma ${initData}`;
  return h;
}

export async function adminAction(initData: string, body: Record<string, unknown>): Promise<string> {
  const r = await fetch("/api/admin", { method: "POST", headers: adminHeaders(initData), body: JSON.stringify(body) });
  if (r.ok) return "";
  const j = (await r.json().catch(() => null)) as { error?: string } | null;
  return j?.error ?? `HTTP ${r.status}`;
}
