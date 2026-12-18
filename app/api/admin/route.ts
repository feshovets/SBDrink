import { NextResponse } from "next/server";
import { resolveAdmin } from "@/lib/admin";
import { isResetWord } from "@/lib/resetWord";
import { DEFAULT_KINDS, kindToRow, rowToKind, type KindDef } from "@/lib/kinds";

// Everything the admin page reads and changes, with the service role, for verified Telegram admins only.
// Anyone else gets the same plain 404 as a missing route.
const notFound = () => new NextResponse("Not found", { status: 404 });
const noStore = { "Cache-Control": "no-store" };
const str = (x: unknown, max = 80) => (typeof x === "string" ? x.trim().slice(0, max) : "");

export async function GET(req: Request) {
  const ctx = await resolveAdmin(req);
  if (!ctx) return notFound();
  const [p, d] = await Promise.all([
    ctx.sb.from("players").select("id,name,avatar_url").order("created_at"),
    ctx.sb.from("drinks").select("id,player_id,kind").eq("voided", false).order("created_at"),
  ]);
  if (p.error || d.error) return NextResponse.json({ error: "load failed" }, { status: 500 });
  return NextResponse.json({ players: p.data, drinks: d.data }, { headers: noStore });
}

// Sanitises a menu sent by the editor: unknown icons, bad measures etc. fall back like stored rows do.
function cleanKinds(x: unknown): KindDef[] | null {
  if (!Array.isArray(x) || x.length === 0 || x.length > 50) return null;
  const list = x.map((k, i) => rowToKind(kindToRow({ ...(k as KindDef), kind: str(k?.kind, 40), label: str(k?.label, 40) }, i)));
  if (list.some((k) => !k.kind || !k.label)) return null;
  if (new Set(list.map((k) => k.kind)).size !== list.length) return null;
  return list;
}

export async function POST(req: Request) {
  const ctx = await resolveAdmin(req);
  if (!ctx) return notFound();
  const { sb } = ctx;
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const action = body?.action;
  const id = str(body?.id);
  const ok = (error?: { message: string } | null) =>
    error ? NextResponse.json({ error: error.message }, { status: 500 }) : NextResponse.json({ ok: true });

  switch (action) {
    case "addPlayer": {
      const name = str(body?.name, 40);
      if (!name) return NextResponse.json({ error: "name" }, { status: 400 });
      return ok((await sb.from("players").insert({ name })).error);
    }
    case "removePlayer":
      if (body?.confirm !== true) return NextResponse.json({ error: "confirm" }, { status: 400 });
      return ok((await sb.from("players").delete().eq("id", id)).error);
    case "addDrink":
      return ok((await sb.from("drinks").insert({ player_id: id, kind: str(body?.kind, 40) })).error);
    case "voidDrink":
      return ok((await sb.from("drinks").update({ voided: true }).eq("id", id)).error);
    case "resetNight":
      if (!isResetWord(body?.confirm)) return NextResponse.json({ error: "confirm" }, { status: 400 });
      return ok((await sb.from("drinks").update({ voided: true }).eq("voided", false)).error);
    case "saveKinds":
    case "resetKinds": {
      const next = action === "resetKinds" ? DEFAULT_KINDS : cleanKinds(body?.kinds);
      if (!next) return NextResponse.json({ error: "kinds" }, { status: 400 });
      const up = await sb.from("drink_kinds").upsert(next.map((k, i) => kindToRow(k, i)));
      if (up.error) return ok(up.error);
      // Retire (not delete) removed kinds so old drinks keep their reference.
      const keep = new Set(next.map((k) => k.kind));
      const { data: all } = await sb.from("drink_kinds").select("kind");
      const retired = (all ?? []).map((r) => String(r.kind)).filter((k) => !keep.has(k));
      if (retired.length) return ok((await sb.from("drink_kinds").update({ active: false }).in("kind", retired)).error);
      return ok();
    }
    default:
      return NextResponse.json({ error: "action" }, { status: 400 });
  }
}
