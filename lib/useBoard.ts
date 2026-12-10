"use client";

import { useEffect, useRef, useState } from "react";
import { getBrowserClient, hasSupabase } from "./supabase";
import type { KindDef } from "./kinds";
import type { Drink, Player } from "./stats";

// 20 people at the event, about half of them actually drinking (the first 10).
const DEMO_PLAYERS: Player[] = [
  "Анна", "Марк", "Олена", "Дмитро", "Софія", "Тарас", "Ірина", "Богдан", "Катерина", "Андрій",
  "Оксана", "Максим", "Наталя", "Юрій", "Вікторія", "Олег", "Марина", "Роман", "Ярослав", "Леся",
].map((name, i) => ({ id: `demo-${i}`, name, avatar_url: null }));
const DEMO_DRINKERS = DEMO_PLAYERS.slice(0, 10);

function demoDrink(kinds: KindDef[], at: number): Drink {
  const k = kinds[Math.floor(Math.random() * kinds.length)];
  const ml = k.measures[Math.floor(Math.random() * k.measures.length)].ml;
  const player = DEMO_DRINKERS[Math.floor(Math.random() * DEMO_DRINKERS.length)];
  return {
    id: crypto.randomUUID(),
    player_id: player.id,
    kind: k.kind,
    ml,
    created_at: new Date(at).toISOString(),
  };
}

// The demo plays a whole event (about 4 days: busy evenings, quiet gaps, nights) in a few real minutes.
const MOCK_MAX_DRINKS = 120;
function nextGap() {
  const r = Math.random();
  if (r < 0.7) return (3 + Math.random() * 9) * 60_000; // a round is on
  if (r < 0.95) return (30 + Math.random() * 120) * 60_000; // a lull
  return (360 + Math.random() * 240) * 60_000; // the night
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
  const [simNow, setSimNow] = useState(0); // demo clock (mock mode only)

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
      const base = Date.now();
      let clock = base;
      let added = 0;
      const seed = setTimeout(() => {
        // newest first, spaced like the rest of the evening
        let at = base;
        setDrinks(
          Array.from({ length: 8 }, () => {
            const d = demoDrink(kindsRef.current, at);
            at -= nextGap();
            return d;
          }),
        );
        setSimNow(base);
      }, 0);
      const t = setInterval(() => {
        if (8 + added >= MOCK_MAX_DRINKS) return;
        added++;
        clock += nextGap();
        const at = clock;
        setSimNow(at);
        setDrinks((d) => [demoDrink(kindsRef.current, at), ...d]);
      }, 3000);
      // Drinks logged from the demo cabinet land on the board as the demo player.
      const onLog = (e: Event) => {
        const { kind, ml } = (e as CustomEvent<{ kind: string; ml: number }>).detail;
        setDrinks((d) => [
          { id: crypto.randomUUID(), player_id: "demo-2", kind, ml, created_at: new Date(clock).toISOString() },
          ...d,
        ]);
      };
      const onUndo = () =>
        setDrinks((d) => {
          const i = d.findIndex((x) => x.player_id === "demo-2");
          return i < 0 ? d : d.filter((_, j) => j !== i);
        });
      window.addEventListener("sbd:mock-drink", onLog);
      window.addEventListener("sbd:mock-undo", onUndo);
      return () => {
        clearTimeout(seed);
        clearInterval(t);
        window.removeEventListener("sbd:mock-drink", onLog);
        window.removeEventListener("sbd:mock-undo", onUndo);
      };
    }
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
      if (p.data) setPlayers(p.data as Player[]);
      if (d.data) setDrinks(d.data.map((x) => ({ ...x, ml: x.volume_ml })) as Drink[]);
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

  return { players, drinks, ready, now: hasSupabase ? now : simNow, demo: !hasSupabase };
}
