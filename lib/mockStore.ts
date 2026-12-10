"use client";

import { useSyncExternalStore } from "react";
import { DEFAULT_KINDS, type KindDef } from "./kinds";
import type { Drink, Player } from "./stats";

// Demo ("mock") data shared by the leaderboard AND the personal cabinet, so they always agree.
// 20 people at the event, about half of them actually drinking (the first 10).
export const DEMO_PLAYERS: Player[] = [
  "Анна", "Марк", "Олена", "Дмитро", "Софія", "Тарас", "Ірина", "Богдан", "Катерина", "Андрій",
  "Оксана", "Максим", "Наталя", "Юрій", "Вікторія", "Олег", "Марина", "Роман", "Ярослав", "Леся",
].map((name, i) => ({ id: `demo-${i}`, name, avatar_url: null }));
export const DEMO_ME_ID = "demo-2"; // "Олена": the person using the demo cabinet
const DEMO_DRINKERS = DEMO_PLAYERS.slice(0, 10);

type Snapshot = { drinks: Drink[]; clock: number };
const EMPTY: Snapshot = { drinks: [], clock: 0 };

let snap: Snapshot = EMPTY;
let kindsRef: KindDef[] = DEFAULT_KINDS;
let timer: ReturnType<typeof setInterval> | null = null;
let added = 0; // auto-generated drinks so far
const listeners = new Set<() => void>();

// The demo plays a whole event (about 4 days: busy evenings, quiet gaps, nights) in a few real minutes.
const MAX_AUTO_DRINKS = 112;
const SEED_DRINKS = 8;
function nextGap() {
  const r = Math.random();
  if (r < 0.7) return (3 + Math.random() * 9) * 60_000; // a round is on
  if (r < 0.95) return (30 + Math.random() * 120) * 60_000; // a lull
  return (360 + Math.random() * 240) * 60_000; // the night
}

function randomDrink(at: number): Drink {
  const k = kindsRef[Math.floor(Math.random() * kindsRef.length)];
  const ml = k.measures[Math.floor(Math.random() * k.measures.length)].ml;
  const player = DEMO_DRINKERS[Math.floor(Math.random() * DEMO_DRINKERS.length)];
  return { id: crypto.randomUUID(), player_id: player.id, kind: k.kind, ml, created_at: new Date(at).toISOString() };
}

function emit(next: Snapshot) {
  snap = next;
  listeners.forEach((l) => l());
}

function start() {
  if (snap.drinks.length === 0) {
    const base = Date.now();
    let at = base;
    // newest first, spaced like the rest of the evening
    const seed = Array.from({ length: SEED_DRINKS }, () => {
      const d = randomDrink(at);
      at -= nextGap();
      return d;
    });
    emit({ drinks: seed, clock: base });
  }
  timer = setInterval(() => {
    if (added >= MAX_AUTO_DRINKS) return;
    added++;
    const at = snap.clock + nextGap();
    emit({ drinks: [randomDrink(at), ...snap.drinks], clock: at });
  }, 3000);
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  if (listeners.size === 1) start();
  return () => {
    listeners.delete(cb);
    if (listeners.size === 0 && timer) {
      clearInterval(timer);
      timer = null;
    }
  };
}
const noopSubscribe = () => () => {};

// Mock mode only. Pass enabled=false in real mode so nothing is generated.
export function useMockData(enabled: boolean): Snapshot {
  const s = useSyncExternalStore(enabled ? subscribe : noopSubscribe, () => snap, () => EMPTY);
  return enabled ? s : EMPTY;
}

// Keep the generator in sync with the drink menu (including custom drinks).
export function setMockKinds(kinds: KindDef[]) {
  kindsRef = kinds;
}

// The demo user logs / undoes a drink from their cabinet: it lands on the board too.
export function mockAddMyDrink(kind: string, ml: number) {
  emit({
    drinks: [{ id: crypto.randomUUID(), player_id: DEMO_ME_ID, kind, ml, created_at: new Date(snap.clock || Date.now()).toISOString() }, ...snap.drinks],
    clock: snap.clock,
  });
}
export function mockRemoveMyLatest() {
  const i = snap.drinks.findIndex((d) => d.player_id === DEMO_ME_ID);
  if (i >= 0) emit({ drinks: snap.drinks.filter((_, j) => j !== i), clock: snap.clock });
}
