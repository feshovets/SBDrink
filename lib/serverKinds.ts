import type { SupabaseClient } from "@supabase/supabase-js";
import { DEFAULT_KINDS, rowToKind, toKindMap, type KindMap } from "./kinds";

// Server-side: all kinds (including retired ones, so history still counts).
export async function loadKinds(sb: SupabaseClient): Promise<KindMap> {
  const { data } = await sb.from("drink_kinds").select("*");
  const list = (data ?? []).map(rowToKind);
  return toKindMap(list.length ? list : DEFAULT_KINDS);
}
