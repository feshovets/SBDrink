import { NextResponse } from "next/server";
import { resolvePlayer } from "@/lib/auth";
import { loadKinds } from "@/lib/serverKinds";
import { defaultMl } from "@/lib/kinds";
import { computeRows, type Drink, type Player } from "@/lib/stats";

const COOLDOWN_MS = 400; // only stops a true double submit (two devices/tabs); the app also guards taps on screen

export async function GET(req: Request) {
  const ctx = await resolvePlayer(req, new URL(req.url).searchParams.get("token"));
  if (!ctx) return NextResponse.json({ error: "invalid" }, { status: 404 });
  const [{ data: players }, { data: drinks }] = await Promise.all([
    ctx.sb.from("players").select("id,name,avatar_url").eq("active", true),
    ctx.sb.from("drinks").select("id,player_id,kind,created_at,volume_ml").eq("voided", false),
  ]);
  const kinds = await loadKinds(ctx.sb);
  const rows = computeRows((players ?? []) as Player[], (drinks ?? []).map((d) => ({ ...d, ml: d.volume_ml })) as Drink[], Date.now(), kinds);
  const mine = rows.find((r) => r.player.id === ctx.player.id);
  // Rank among the people who actually drank (ties share a rank); 0 = hasn't drunk yet.
  const drinkers = rows.filter((r) => r.units > 0);
  const units = mine?.units ?? 0;
  return NextResponse.json({
    player: ctx.player,
    units,
    alcohol: mine?.alcohol ?? 0,
    rank: units > 0 ? drinkers.findIndex((r) => r.units === units) + 1 : 0,
    total: Math.max(drinkers.length, 1),
    // Their own history, for the profile breakdown.
    drinks: (drinks ?? [])
      .filter((d) => d.player_id === ctx.player.id)
      .map((d) => ({ kind: d.kind, ml: d.volume_ml, created_at: d.created_at })),
  });
}

export async function POST(req: Request) {
  const { token, kind, ml } = await req.json().catch(() => ({}));
  const ctx = await resolvePlayer(req, token);
  if (!ctx) return NextResponse.json({ error: "invalid" }, { status: 404 });
  const kinds = await loadKinds(ctx.sb);
  if (typeof kind !== "string" || !kinds[kind] || kinds[kind].active === false) {
    return NextResponse.json({ error: "badKind" }, { status: 400 });
  }
  // Only the drink's own serving sizes are accepted (a missing volume means its largest serving).
  const allowed = kinds[kind].measures.map((m) => m.ml);
  const poured = ml === undefined ? defaultMl(kinds[kind]) : ml;
  if (typeof poured !== "number" || !allowed.includes(poured)) {
    return NextResponse.json({ error: "badMeasure" }, { status: 400 });
  }

  const { data: last } = await ctx.sb
    .from("drinks")
    .select("created_at")
    .eq("player_id", ctx.player.id)
    .eq("voided", false)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (last && Date.now() - new Date(last.created_at).getTime() < COOLDOWN_MS) {
    return NextResponse.json({ error: "cooldown" }, { status: 429 });
  }
  const { error } = await ctx.sb
    .from("drinks")
    .insert({ player_id: ctx.player.id, kind, volume_ml: poured });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const { token } = await req.json().catch(() => ({}));
  const ctx = await resolvePlayer(req, token);
  if (!ctx) return NextResponse.json({ error: "invalid" }, { status: 404 });
  const { data: last } = await ctx.sb
    .from("drinks")
    .select("id")
    .eq("player_id", ctx.player.id)
    .eq("voided", false)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!last) return NextResponse.json({ ok: true });
  await ctx.sb.from("drinks").update({ voided: true }).eq("id", last.id);
  return NextResponse.json({ ok: true });
}
