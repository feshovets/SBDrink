import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE, open } from "@/lib/adminKey";

// /admin is only reachable with the signed session cookie handed out by /api/admin-enter.
// Everyone else gets a 404 with a joke (app/nope).
export function proxy(req: NextRequest) {
  if (open("session", req.cookies.get(ADMIN_COOKIE)?.value)) return NextResponse.next();
  return NextResponse.rewrite(new URL("/nope", req.url), { status: 404 });
}

export const config = { matcher: ["/admin", "/admin/:path*"] };
