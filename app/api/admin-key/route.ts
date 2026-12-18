import { NextResponse } from "next/server";
import { hasSupabase } from "@/lib/supabase";
import { resolveAdmin } from "@/lib/admin";
import { HOLD_MIN_MS, START_TTL_MS, TICKET_TTL_MS, allow, open, seal } from "@/lib/adminKey";

const notFound = () => new NextResponse("Not found", { status: 404 });
const noStore = { "Cache-Control": "no-store" };

// Step 1 ("start") when a logo hold begins, step 2 ("claim") when the hold is over. Players only; a claim
// is honoured only if the server itself saw >= HOLD_MIN_MS between the two, so replaying one request is useless.
export async function POST(req: Request) {
  const body: unknown = await req.json().catch(() => null);
  const { phase, start } = (typeof body === "object" && body !== null ? body : {}) as Record<string, unknown>;

  // Admins only (everyone else sees nothing happen). Mock mode has no accounts: the demo player stands in.
  const player = hasSupabase ? (await resolveAdmin(req))?.player.id : "demo";
  if (!player) return notFound();

  if (phase === "start") {
    if (!allow(player, 12)) return NextResponse.json({ error: "slow down" }, { status: 429 });
    return NextResponse.json({ start: seal("start", player, START_TTL_MS) }, { headers: noStore });
  }

  if (phase === "claim") {
    const s = typeof start === "string" ? open("start", start) : null;
    if (!s || s.p !== player || Date.now() - s.t < HOLD_MIN_MS) return notFound();
    return NextResponse.json({ key: seal("ticket", player, TICKET_TTL_MS) }, { headers: noStore });
  }

  return notFound();
}
