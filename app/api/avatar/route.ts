import { NextResponse } from "next/server";
import { resolvePlayer } from "@/lib/auth";

export async function POST(req: Request) {
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
  if (!file.type.startsWith("image/") || file.size > 2_000_000) {
    return NextResponse.json({ error: "Image up to 2MB only" }, { status: 400 });
  }
  const ctx = await resolvePlayer(req);
  if (!ctx) return NextResponse.json({ error: "invalid" }, { status: 401 });
  const { sb, player } = ctx;

  const path = `${player.id}-${Date.now()}.jpg`;
  const { error } = await sb.storage
    .from("avatars")
    .upload(path, await file.arrayBuffer(), { contentType: "image/jpeg" });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  const url = sb.storage.from("avatars").getPublicUrl(path).data.publicUrl;
  await sb.from("players").update({ avatar_url: url, avatar_hidden: false }).eq("id", player.id);
  return NextResponse.json({ url });
}
