import { NextResponse } from "next/server";
import { botApi, sameSecret, webhookSecret } from "@/lib/telegram/bot-api";

// One-time bot setup: open https://<host>/api/telegram/setup?secret=<TELEGRAM_WEBHOOK_SECRET> in a browser.
// Points the bot's webhook here, registers the /start command and sets the chat menu button to the Mini App.
// Safe to run again (e.g. after a domain change). Returns only ok/description per step, never the token.
export async function GET(req: Request) {
  const url = new URL(req.url);
  if (!webhookSecret() || !sameSecret(url.searchParams.get("secret"))) {
    return new NextResponse("Not found", { status: 404 });
  }
  const origin = url.origin;
  const steps = {
    webhook: await botApi("setWebhook", {
      url: `${origin}/api/telegram/webhook`,
      secret_token: webhookSecret(),
      allowed_updates: ["message"],
      drop_pending_updates: true,
    }),
    commands: await botApi("setMyCommands", { commands: [{ command: "start", description: "Відкрити таблицю" }] }),
    menuButton: await botApi("setChatMenuButton", {
      menu_button: { type: "web_app", text: "Відкрити", web_app: { url: `${origin}/` } },
    }),
  };
  const report = Object.fromEntries(Object.entries(steps).map(([k, v]) => [k, { ok: v.ok, description: v.description }]));
  return NextResponse.json(report, { headers: { "Cache-Control": "no-store" } });
}
