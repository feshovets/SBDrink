"use client";

import { useEffect, useMemo, useState } from "react";
import { getBrowserClient, hasSupabase } from "./supabase";
import type { KindDef } from "./kinds";
import type { Drink, Player } from "./stats";
import { DEMO_ME_ID, DEMO_PLAYERS, setMockKinds, useMockData } from "./mockStore";
import { useDemoProfile } from "./demoProfile";

export function useBoard(kinds: KindDef[]) {
  const [livePlayers, setLivePlayers] = useState<Player[]>([]);
  const [liveDrinks, setLiveDrinks] = useState<Drink[]>([]);
  const [ready, setReady] = useState(!hasSupabase);
  const [now, setNow] = useState(0);
  const mock = useMockData(!hasSupabase);
  const profile = useDemoProfile();

  useEffect(() => {
    setMockKinds(kinds);
  }, [kinds]);

  useEffect(() => {
    const first = setTimeout(() => setNow(Date.now()), 0);
    const t = setInterval(() => setNow(Date.now()), 15_000);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, []);

  // Demo: the person using the cabinet can rename themselves / change their photo; the board shows it too.
  const mockPlayers = useMemo(
    () =>
      DEMO_PLAYERS.map((p) =>
        p.id === DEMO_ME_ID && profile
          ? { ...p, name: profile.name ?? p.name, avatar_url: profile.avatar ?? p.avatar_url }
          : p,
      ),
    [profile],
  );

  useEffect(() => {
    if (!hasSupabase) return;
    const sb = getBrowserClient();
    let alive = true;
    const load = async () => {
      const [p, d] = await Promise.all([
        sb.from("players_public").select("id,name,avatar_url").eq("active", true),
        sb
          .from("drinks")
          .select("id,player_id,kind,created_at,volume_ml")
          .eq("voided", false)
          .order("created_at", { ascending: false })
          .limit(2000),
      ]);
      if (!alive) return;
      if (p.data) setLivePlayers(p.data as Player[]);
      if (d.data) setLiveDrinks(d.data.map((x) => ({ ...x, ml: x.volume_ml })) as Drink[]);
      setReady(true);
    };
    load();
    const channel = sb
      .channel("drinks-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "drinks" }, load)
      .subscribe();
    const poll = setInterval(load, 10_000);
    return () => {
      alive = false;
      clearInterval(poll);
      sb.removeChannel(channel);
    };
  }, []);

  return hasSupabase
    ? { players: livePlayers, drinks: liveDrinks, ready, now, demo: false }
    : { players: mockPlayers, drinks: mock.drinks, ready: true, now: mock.clock, demo: true };
}
