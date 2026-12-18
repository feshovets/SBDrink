// Bot username from NEXT_PUBLIC_TELEGRAM_BOT_USERNAME, normalized: "sb_drink_bot", "@sb_drink_bot" and
// "https://t.me/sb_drink_bot" all give "sb_drink_bot" (the Login Widget and t.me links need the bare name).
export const BOT_USERNAME =
  (process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME ?? "")
    .trim()
    .replace(/^(https?:\/\/)?(www\.)?(t\.me|telegram\.me)\//i, "")
    .replace(/^@/, "")
    .replace(/[/?#].*$/, "") || undefined;
