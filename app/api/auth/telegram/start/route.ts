import { NextResponse } from "next/server";

// Our own "Log in with Telegram" button lands here instead of embedding Telegram's widget iframe (which can't
// be styled). We send the browser to Telegram's login page; after the user confirms, Telegram returns to "/"
// with the signed user in the URL fragment (#tgAuthResult=...), and the login screen passes it to
// /api/auth/telegram/widget for the usual signature check. The bot id is the public part of the token.
export async function GET(req: Request) {
  const origin = new URL(req.url).origin;
  const botId = process.env.TELEGRAM_BOT_TOKEN?.split(":")[0];
  if (!botId || !/^\d+$/.test(botId)) {
    return NextResponse.redirect(new URL("/?login=notConfigured", origin), 303);
  }
  const auth = new URL("https://oauth.telegram.org/auth");
  auth.searchParams.set("bot_id", botId);
  auth.searchParams.set("origin", origin);
  auth.searchParams.set("return_to", `${origin}/`);
  const res = NextResponse.redirect(auth, 303);
  res.headers.set("Cache-Control", "no-store");
  return res;
}
