import { NextResponse } from "next/server";
import { resolvePlayer } from "@/lib/auth";

const CONTROL_CHARS = /[\p{Cc}\u2028\u2029]/u;

export async function PATCH(req: Request) {
  const body: unknown = await req.json().catch(() => null);
  const { name, removeAvatar } = (typeof body === "object" && body !== null ? body : {}) as Record<string, unknown>;

  // Drop the photo (e.g. a Telegram one that looks odd): the person falls back to their initial.
  if (removeAvatar === true) {
    const ctx = await resolvePlayer(req);
    if (!ctx) return NextResponse.json({ error: "invalid" }, { status: 401 });
    const { error } = await ctx.sb.from("players").update({ avatar_url: null, avatar_hidden: true }).eq("id", ctx.player.id);
    if (error) return NextResponse.json({ error: "genericErr" }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  if (typeof name !== "string") return NextResponse.json({ error: "badName" }, { status: 400 });
  const trimmed = name.trim();
  if (trimmed.length < 1 || trimmed.length > 40 || CONTROL_CHARS.test(trimmed)) {
    return NextResponse.json({ error: "badName" }, { status: 400 });
  }

  const ctx = await resolvePlayer(req);
  if (!ctx) return NextResponse.json({ error: "invalid" }, { status: 401 });
  const { error } = await ctx.sb.from("players").update({ name: trimmed }).eq("id", ctx.player.id);
  if (error) return NextResponse.json({ error: "genericErr" }, { status: 500 });
  return NextResponse.json({ ok: true, name: trimmed });
}
