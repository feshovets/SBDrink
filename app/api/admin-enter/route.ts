import { NextResponse } from "next/server";
import { ADMIN_COOKIE, SESSION_TTL_MS, consume, open, seal } from "@/lib/adminKey";

// Redeems a ticket (once) for a session cookie, then lands on /admin so the key never stays in the URL.
// A bad, used or expired key looks exactly like any other missing page.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const ticket = open("ticket", url.searchParams.get("k"));
  if (!ticket || !consume(ticket)) return new NextResponse("Not found", { status: 404 });
  const res = NextResponse.redirect(new URL("/admin", url.origin));
  // Telegram Web runs the Mini App in a cross-site iframe: there only a SameSite=None (partitioned) cookie
  // is kept. Every admin action is checked again server-side, so the cookie only opens the page.
  const prod = process.env.NODE_ENV === "production";
  res.cookies.set(ADMIN_COOKIE, seal("session", ticket.p, SESSION_TTL_MS), {
    httpOnly: true,
    sameSite: prod ? "none" : "lax",
    secure: prod,
    partitioned: prod,
    path: "/",
    maxAge: SESSION_TTL_MS / 1000,
  });
  res.headers.set("Cache-Control", "no-store");
  return res;
}
