"use client";

import { useSyncExternalStore } from "react";

// A tiny external store: bump it to make the garland and the tree's ornaments glow at random.
let count = 0;
const listeners = new Set<() => void>();

export function triggerGlow() {
  count++;
  listeners.forEach((l) => l());
}

export function useGlow() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => {
        listeners.delete(cb);
      };
    },
    () => count,
    () => 0,
  );
}
