import { NextResponse } from "next/server";
import { upsertTelegramPlayer } from "@/lib/auth";
import { getServiceClient } from "@/lib/supabase";
import { SESSION_COOKIE, sealSession, sessionCookieOptions } from "@/lib/session";
import { verifyLoginWidget } from "@/lib/telegram/verify";

// The Telegram Login Widget redirects here (data-auth-url) with the signed user fields in the query string.
// On success: player row ensured, session cookie set, back to the dashboard. Never echoes the query back.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const fail = (reason: string) => {
    const res = NextResponse.redirect(new URL(`/?login=${reason}`, url.origin), 303);
    res.headers.set("Cache-Control", "no-store");
    return res;
  };

  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  if (!botToken) return fail("notConfigured");
  const v = verifyLoginWidget(url.searchParams, botToken);
  if (!v.ok) return fail("invalid");

  try {
    const { player } = await upsertTelegramPlayer(getServiceClient(), v.user);
    if (!player.active) return fail("inactive");
  } catch {
    return fail("error");
  }
  const session = sealSession(v.user.id);
  if (!session) return fail("notConfigured");

  const res = NextResponse.redirect(new URL("/", url.origin), 303);
  res.cookies.set(SESSION_COOKIE, session, sessionCookieOptions);
  res.headers.set("Cache-Control", "no-store");
  return res;
}
