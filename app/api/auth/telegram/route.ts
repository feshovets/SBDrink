import { NextResponse } from "next/server";
import { isAdminTelegramId, telegramUserFromRequest, upsertTelegramPlayer } from "@/lib/auth";
import { getServiceClient } from "@/lib/supabase";
import { SESSION_COOKIE, sealSession, sessionCookieOptions } from "@/lib/session";

export async function POST(req: Request) {
  if (!process.env.TELEGRAM_BOT_TOKEN) {
    return NextResponse.json({ error: "notConfigured" }, { status: 503 });
  }
  const user = telegramUserFromRequest(req);
  if (!user) return NextResponse.json({ error: "invalid" }, { status: 401 });

  try {
    const { player, isNew } = await upsertTelegramPlayer(getServiceClient(), user);
    if (!player.active) return NextResponse.json({ error: "invalid" }, { status: 403 });
    const res = NextResponse.json({
      player: { id: player.id, name: player.name, avatar_url: player.avatar_url },
      isNew,
      isAdmin: isAdminTelegramId(user.id),
    });
    // Lets the Mini App's own browser keep the session; requests still send initData, which is what counts
    // when the cookie is blocked (Telegram Web runs the Mini App in a third-party iframe).
    const session = sealSession(user.id);
    if (session) res.cookies.set(SESSION_COOKIE, session, sessionCookieOptions);
    return res;
  } catch {
    return NextResponse.json({ error: "genericErr" }, { status: 500 });
  }
}
