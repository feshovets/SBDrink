import { isAdminTelegramId, resolvePlayer, type AuthContext } from "./auth";

type AdminRow = { telegram_id: number | null; is_admin?: boolean };

// The caller, if they are a signed-in Telegram player who is an admin: players.is_admin, or listed in
// TELEGRAM_ADMIN_IDS. Fails closed (null) when the player can't be read.
export async function resolveAdmin(req: Request): Promise<AuthContext | null> {
  const ctx = await resolvePlayer(req);
  if (!ctx) return null;
  const read = (cols: string) => ctx.sb.from("players").select(cols).eq("id", ctx.player.id).maybeSingle<AdminRow>();
  let res = await read("telegram_id,is_admin");
  if (res.error) res = await read("telegram_id"); // before the is_admin migration: env list only
  const row = res.data;
  if (res.error || !row) return null;
  const listed = row.telegram_id != null && isAdminTelegramId(Number(row.telegram_id));
  return row.is_admin === true || listed ? ctx : null;
}
