import { NextResponse } from "next/server";
import { resolveAdmin } from "@/lib/admin";

// An admin sets any player's photo (already cropped to a square JPEG in the browser).
export async function POST(req: Request) {
  const ctx = await resolveAdmin(req);
  if (!ctx) return new NextResponse("Not found", { status: 404 });
  const form = await req.formData();
  const file = form.get("file");
  const id = form.get("id");
  if (!(file instanceof File) || typeof id !== "string" || !id) {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
  if (!file.type.startsWith("image/") || file.size > 2_000_000) {
    return NextResponse.json({ error: "Image up to 2MB only" }, { status: 400 });
  }
  const { sb } = ctx;
  const path = `${id}-${Date.now()}.jpg`;
  const up = await sb.storage.from("avatars").upload(path, await file.arrayBuffer(), { contentType: "image/jpeg" });
  if (up.error) return NextResponse.json({ error: up.error.message }, { status: 500 });
  const url = sb.storage.from("avatars").getPublicUrl(path).data.publicUrl;
  const { error } = await sb.from("players").update({ avatar_url: url, avatar_hidden: false }).eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ url });
}
