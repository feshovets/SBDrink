import type { SupabaseClient } from "@supabase/supabase-js";
import { getServiceClient } from "./supabase";
import { sessionFromRequest } from "./session";
import { fetchTelegramPhoto } from "./telegram/photo";
import { verifyInitData, type TelegramUser } from "./telegram/verify";

export type AuthedPlayer = { id: string; name: string; avatar_url: string | null };
export type AuthContext = { sb: SupabaseClient; player: AuthedPlayer };

const COLUMNS = "id,name,avatar_url,active,username";

type Row = AuthedPlayer & { active: boolean; username: string | null };

export function isAdminTelegramId(id: number): boolean {
  return (process.env.TELEGRAM_ADMIN_IDS ?? "")
    .split(",")
    .some((s) => s.trim() !== "" && Number(s.trim()) === id);
}

// Returns the verified Telegram user from `Authorization: tma <initData>`, or null.
export function telegramUserFromRequest(req: Request): TelegramUser | null {
  const header = req.headers.get("authorization") ?? "";
  if (!header.toLowerCase().startsWith("tma ")) return null;
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  if (!botToken) return null;
  const res = verifyInitData(header.slice(4).trim(), botToken);
  return res.ok ? res.user : null;
}

export function defaultDisplayName(u: TelegramUser): string {
  return [u.first_name, u.last_name].filter(Boolean).join(" ").trim().slice(0, 40) || "Player";
}

async function mirrorPhoto(sb: SupabaseClient, playerId: string, photoUrl: string): Promise<string | null> {
  const photo = await fetchTelegramPhoto(photoUrl);
  if (!photo) return null;
  const path = `${playerId}-${Date.now()}.${photo.ext}`;
  const { error } = await sb.storage.from("avatars").upload(path, photo.bytes, { contentType: photo.contentType });
  if (error) return null;
  const url = sb.storage.from("avatars").getPublicUrl(path).data.publicUrl;
  await sb.from("players").update({ avatar_url: url }).eq("id", playerId);
  return url;
}

export async function upsertTelegramPlayer(
  sb: SupabaseClient,
  user: TelegramUser,
): Promise<{ player: Row; isNew: boolean }> {
  const find = () => sb.from("players").select(COLUMNS).eq("telegram_id", user.id).maybeSingle<Row>();
  const existing = (await find()).data;
  if (existing) {
    const username = user.username ?? null;
    if (existing.username !== username) {
      await sb.from("players").update({ username }).eq("id", existing.id);
      existing.username = username;
    }
    return { player: existing, isNew: false };
  }

  const { data: created, error } = await sb
    .from("players")
    .insert({ telegram_id: user.id, name: defaultDisplayName(user), username: user.username ?? null })
    .select(COLUMNS)
    .single<Row>();
  if (error || !created) {
    // Lost a concurrent first-login race on the unique telegram_id: use the winner's row.
    const winner = (await find()).data;
    if (winner) return { player: winner, isNew: false };
    throw new Error("player create failed");
  }
  if (user.photo_url) created.avatar_url = await mirrorPhoto(sb, created.id, user.photo_url);
  return { player: created, isNew: true };
}

// Who is calling: `Authorization: tma <initData>` (Telegram Mini App), else the signed session cookie
// (set after a verified Mini App or Login Widget sign-in). Only active players get through.
export async function resolvePlayer(req: Request): Promise<AuthContext | null> {
  const sb = getServiceClient();
  let row: Row | null = null;

  if ((req.headers.get("authorization") ?? "").toLowerCase().startsWith("tma ")) {
    const user = telegramUserFromRequest(req);
    if (!user) return null;
    row = (await upsertTelegramPlayer(sb, user)).player;
  } else {
    const telegramId = sessionFromRequest(req);
    if (telegramId === null) return null;
    row = (await sb.from("players").select(COLUMNS).eq("telegram_id", telegramId).maybeSingle<Row>()).data;
  }

  if (!row?.active) return null;
  return { sb, player: { id: row.id, name: row.name, avatar_url: row.avatar_url } };
}
