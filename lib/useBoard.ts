"use client";

import { useEffect, useRef, useState } from "react";
import { getBrowserClient, hasSupabase } from "./supabase";
import type { KindDef } from "./kinds";
import type { Drink, Player } from "./stats";

const DEMO_PLAYERS: Player[] = ["Анна", "Марк", "Олена", "Дмитро", "Софія", "Тарас"].map(
  (name, i) => ({ id: `demo-${i}`, name, avatar_url: null }),
);

function demoDrink(kinds: KindDef[]): Drink {
  const kind = kinds[Math.floor(Math.random() * kinds.length)].kind;
  const player = DEMO_PLAYERS[Math.floor(Math.random() * DEMO_PLAYERS.length)];
  return {
    id: crypto.randomUUID(),
    player_id: player.id,
    kind,
    created_at: new Date().toISOString(),
  };
}

export function useBoard(kinds: KindDef[]) {
  const kindsRef = useRef(kinds);
  useEffect(() => {
    kindsRef.current = kinds;
  }, [kinds]);
  const [players, setPlayers] = useState<Player[]>(hasSupabase ? [] : DEMO_PLAYERS);
  const [drinks, setDrinks] = useState<Drink[]>([]);
  const [ready, setReady] = useState(!hasSupabase);
  const [now, setNow] = useState(0);

  useEffect(() => {
    const first = setTimeout(() => setNow(Date.now()), 0);
    const t = setInterval(() => setNow(Date.now()), 15_000);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, []);

  useEffect(() => {
    if (!hasSupabase) {
      const seed = setTimeout(() => setDrinks(Array.from({ length: 8 }, () => demoDrink(kindsRef.current))), 0);
      const t = setInterval(() => setDrinks((d) => [demoDrink(kindsRef.current), ...d]), 4000);
      return () => {
        clearTimeout(seed);
        clearInterval(t);
      };
    }
    const sb = getBrowserClient();
    let alive = true;
    const load = async () => {
      const [p, d] = await Promise.all([
        sb.from("players_public").select("id,name,avatar_url").eq("active", true),
        sb
          .from("drinks")
          .select("id,player_id,kind,created_at")
          .eq("voided", false)
          .order("created_at", { ascending: false })
          .limit(2000),
      ]);
      if (!alive) return;
      if (p.data) setPlayers(p.data as Player[]);
      if (d.data) setDrinks(d.data as Drink[]);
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

  return { players, drinks, ready, now, demo: !hasSupabase };
}
