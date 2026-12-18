import { NextResponse } from "next/server";
import { resolvePlayer } from "@/lib/auth";

// Dashboard data. Only for signed-in players (Telegram initData or session cookie): the tables are no
// longer readable with the public Supabase key, so this route is the only way to see the board.
export async function GET(req: Request) {
  const ctx = await resolvePlayer(req);
  if (!ctx) return NextResponse.json({ error: "unauthorized" }, { status: 401, headers: { "Cache-Control": "no-store" } });
  const [p, d] = await Promise.all([
    ctx.sb.from("players").select("id,name,avatar_url").eq("active", true),
    ctx.sb
      .from("drinks")
      .select("id,player_id,kind,created_at,volume_ml")
      .eq("voided", false)
      .order("created_at", { ascending: false })
      .limit(2000),
  ]);
  if (p.error || d.error) return NextResponse.json({ error: "genericErr" }, { status: 500 });
  return NextResponse.json(
    { me: ctx.player.id, players: p.data, drinks: d.data },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
