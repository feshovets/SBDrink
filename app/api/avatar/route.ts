import { NextResponse } from "next/server";
import { resolvePlayer } from "@/lib/auth";

export async function POST(req: Request) {
  const form = await req.formData();
  const token = form.get("token");
  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
  if (!file.type.startsWith("image/") || file.size > 2_000_000) {
    return NextResponse.json({ error: "Image up to 2MB only" }, { status: 400 });
  }
  const ctx = await resolvePlayer(req, token);
  if (!ctx) return NextResponse.json({ error: "Unknown link" }, { status: 404 });
  const { sb, player } = ctx;

  const path = `${player.id}-${Date.now()}.jpg`;
  const { error } = await sb.storage
    .from("avatars")
    .upload(path, await file.arrayBuffer(), { contentType: "image/jpeg" });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const url = sb.storage.from("avatars").getPublicUrl(path).data.publicUrl;
  await sb.from("players").update({ avatar_url: url }).eq("id", player.id);
  return NextResponse.json({ url });
}
