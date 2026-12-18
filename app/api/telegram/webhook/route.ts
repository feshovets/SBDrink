import { NextResponse } from "next/server";
import { botApi, openAppButton, sameSecret } from "@/lib/telegram/bot-api";

type Update = {
  message?: { chat: { id: number; type: string }; text?: string; from?: { first_name?: string } };
};

const START_TEXT = (name?: string) =>
  [
    `Привіт${name ? `, ${name}` : ""}! 🎄`,
    "Це різдвяна таблиця ScoutBytes: записуй напої і дивись, хто сьогодні лідер.",
    "Тисни кнопку, щоб відкрити.",
  ].join("\n\n");

// Telegram calls this for every message to the bot (set up once via /api/telegram/setup).
// Only requests carrying our secret are accepted. Always answers 200 so Telegram doesn't retry.
export async function POST(req: Request) {
  if (!sameSecret(req.headers.get("x-telegram-bot-api-secret-token"))) {
    return new NextResponse("Not found", { status: 404 });
  }
  const update: Update | null = await req.json().catch(() => null);
  const msg = update?.message;
  // Mini App buttons only work in private chats.
  if (msg && msg.chat.type === "private" && typeof msg.text === "string" && /^\/start(\s|@|$)/.test(msg.text)) {
    const origin = new URL(req.url).origin;
    await botApi("sendMessage", {
      chat_id: msg.chat.id,
      text: START_TEXT(msg.from?.first_name?.slice(0, 40)),
      reply_markup: { inline_keyboard: [[openAppButton(origin)]] },
    });
  }
  return NextResponse.json({ ok: true });
}
