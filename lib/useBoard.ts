"use client";

import { useEffect, useMemo, useState } from "react";
import { hasSupabase } from "./supabase";
import { useTelegram } from "./telegram/client";
import type { KindDef } from "./kinds";
import type { Drink, Player } from "./stats";
import { DEMO_ME_ID, DEMO_PLAYERS, setMockKinds, useMockData } from "./mockStore";
import { useDemoProfile } from "./demoProfile";

// Fired after this device logs or undoes a drink, so the board refreshes right away instead of on the next poll.
export const BOARD_CHANGED = "sbd:board-changed";
export const notifyBoardChanged = () => window.dispatchEvent(new Event(BOARD_CHANGED));

const POLL_MS = 5_000;

// "loading" until the first answer; "denied" means not signed in with Telegram (show the login screen).
export type BoardAuth = "loading" | "ok" | "denied";

export function useBoard(kinds: KindDef[]) {
  const [livePlayers, setLivePlayers] = useState<Player[]>([]);
  const [liveDrinks, setLiveDrinks] = useState<Drink[]>([]);
  const [ready, setReady] = useState(!hasSupabase);
  const [auth, setAuth] = useState<BoardAuth>(hasSupabase ? "loading" : "ok");
  const tg = useTelegram();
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

  // Inside the Mini App the request carries initData; in a browser the session cookie does the job.
  const initData = tg.initData;
  const tgReady = tg.ready;
  useEffect(() => {
    if (!hasSupabase || !tgReady) return;
    let alive = true;
    const headers: Record<string, string> = initData ? { Authorization: `tma ${initData}` } : {};
    const load = async () => {
      let r: Response;
      try {
        r = await fetch("/api/board", { headers, cache: "no-store" });
      } catch {
        return; // offline for a moment: keep what is on screen, the next poll retries
      }
      if (!alive) return;
      if (r.status === 401) {
        setAuth("denied"); // the login screen takes over; signing in reloads the page
        clearInterval(poll);
        return;
      }
      if (!r.ok) return;
      const j: { players: Player[]; drinks: (Drink & { volume_ml: number | null })[] } = await r.json();
      if (!alive) return;
      setLivePlayers(j.players);
      setLiveDrinks(j.drinks.map((x) => ({ ...x, ml: x.volume_ml })));
      setAuth("ok");
      setReady(true);
    };
    const poll = setInterval(() => document.visibilityState === "visible" && load(), POLL_MS);
    load();
    window.addEventListener(BOARD_CHANGED, load);
    return () => {
      alive = false;
      clearInterval(poll);
      window.removeEventListener(BOARD_CHANGED, load);
    };
  }, [tgReady, initData]);

  return hasSupabase
    ? { players: livePlayers, drinks: liveDrinks, ready, now, demo: false, auth }
    : { players: mockPlayers, drinks: mock.drinks, ready: true, now: mock.clock, demo: true, auth: "ok" as BoardAuth };
}
