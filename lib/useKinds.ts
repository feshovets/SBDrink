"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { DEFAULT_KINDS, kindToRow, normalizeKind, rowToKind, toKindMap, type KindDef, type KindMap } from "./kinds";
import { getBrowserClient, hasSupabase } from "./supabase";

type Api = {
  kinds: KindDef[]; // active kinds, in display order
  byId: KindMap; // every known kind (incl. retired) for computing stats
  ready: boolean;
  save: (list: KindDef[]) => Promise<void>;
  reset: () => Promise<void>;
};

// ---------- mock mode: kept in this browser's localStorage ----------
const KEY = "sbd.kinds.v1";
const listeners = new Set<() => void>();
let cache: { raw: string | null; list: KindDef[] } | null = null;

function valid(x: unknown): x is KindDef[] {
  return (
    Array.isArray(x) &&
    x.length > 0 &&
    x.every((k) => k && typeof k.kind === "string" && typeof k.label === "string" && (Array.isArray(k.measures) || typeof k.ml === "number"))
  );
}

function readLocal(): KindDef[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {}
  if (cache && cache.raw === raw) return cache.list;
  let list = DEFAULT_KINDS;
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (valid(parsed)) list = parsed.map(normalizeKind);
    } catch {}
  }
  cache = { raw, list };
  return list;
}

function subscribeLocal(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

function writeLocal(list: KindDef[] | null) {
  try {
    if (list) localStorage.setItem(KEY, JSON.stringify(list));
    else localStorage.removeItem(KEY);
  } catch {}
  listeners.forEach((f) => f());
}

function useKindsLocal(): Api {
  const kinds = useSyncExternalStore(subscribeLocal, readLocal, () => DEFAULT_KINDS);
  const byId = useMemo(() => toKindMap(kinds), [kinds]);
  const save = useCallback(async (list: KindDef[]) => writeLocal(list), []);
  const reset = useCallback(async () => writeLocal(null), []);
  return { kinds, byId, ready: true, save, reset };
}

// ---------- Supabase mode: drink_kinds table ----------
function useKindsRemote(): Api {
  const [all, setAll] = useState<KindDef[] | null>(null);

  const load = useCallback(async () => {
    const { data } = await getBrowserClient().from("drink_kinds").select("*").order("sort");
    setAll(data && data.length ? data.map(rowToKind) : DEFAULT_KINDS);
  }, []);

  useEffect(() => {
    let alive = true;
    getBrowserClient()
      .from("drink_kinds")
      .select("*")
      .order("sort")
      .then(({ data }) => {
        if (alive) setAll(data && data.length ? data.map(rowToKind) : DEFAULT_KINDS);
      });
    return () => {
      alive = false;
    };
  }, []);

  const list = all ?? DEFAULT_KINDS;
  const kinds = useMemo(() => list.filter((k) => k.active !== false), [list]);
  const byId = useMemo(() => toKindMap(list), [list]);

  const persist = useCallback(
    async (next: KindDef[]) => {
      const sb = getBrowserClient();
      const keep = new Set(next.map((k) => k.kind));
      await sb.from("drink_kinds").upsert(next.map((k, i) => kindToRow(k, i)));
      // Retire (not delete) removed kinds so old drinks keep their reference.
      const retired = list.filter((k) => !keep.has(k.kind)).map((k) => k.kind);
      if (retired.length) await sb.from("drink_kinds").update({ active: false }).in("kind", retired);
      await load();
    },
    [list, load],
  );

  return {
    kinds,
    byId,
    ready: all !== null,
    save: persist,
    reset: () => persist(DEFAULT_KINDS),
  };
}

export const useKinds: () => Api = hasSupabase ? useKindsRemote : useKindsLocal;
