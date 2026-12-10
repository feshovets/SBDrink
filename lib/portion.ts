"use client";

import { useSyncExternalStore } from "react";
import type { KindDef } from "./kinds";

// The serving size picked with the S / M (/ L) switch: an index into each drink's sizes sorted small -> large.
// Default M. It lives here, not in the cards, so the switch can sit in the drawer footer.
const DEFAULT_INDEX = 1;
let index = DEFAULT_INDEX;
const listeners = new Set<() => void>();

function set(next: number) {
  if (next === index) return;
  index = next;
  listeners.forEach((l) => l());
}

export const setPortionIndex = (i: number) => set(i);
export const resetPortion = () => {
  set(DEFAULT_INDEX);
  setChartOpen(false);
};

export function usePortionIndex() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => {
        listeners.delete(cb);
      };
    },
    () => index,
    () => DEFAULT_INDEX,
  );
}

// S/M always; L only when some drink has three sizes.
export const portionCount = (kinds: KindDef[]) => Math.min(3, Math.max(2, ...kinds.map((k) => k.measures.length)));

// The serving a drink logs for the chosen size (drinks with fewer sizes use their largest).
export function measureFor(k: KindDef, pick: number, count: number) {
  const sorted = [...k.measures].sort((a, b) => a.ml - b.ml);
  return sorted[Math.min(Math.min(pick, count - 1), sorted.length - 1)];
}

// Whether the size switch (the drawer footer) should hide: it means nothing on the stats view or the confirmation.
let chart = false;
const chartListeners = new Set<() => void>();
export function setChartOpen(next: boolean) {
  if (next === chart) return;
  chart = next;
  chartListeners.forEach((l) => l());
}
export function useChartOpen() {
  return useSyncExternalStore(
    (cb) => {
      chartListeners.add(cb);
      return () => {
        chartListeners.delete(cb);
      };
    },
    () => chart,
    () => false,
  );
}
