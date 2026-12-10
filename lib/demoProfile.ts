"use client";

import { useSyncExternalStore } from "react";

// In demo mode the person can still edit their name and photo; it lives in this browser.
export type DemoProfile = { name?: string; avatar?: string } | null;

const KEY = "sbd.demoProfile";
const listeners = new Set<() => void>();
let cache: { raw: string | null; value: DemoProfile } | null = null;

function read(): DemoProfile {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {}
  if (cache && cache.raw === raw) return cache.value;
  let value: DemoProfile = null;
  if (raw) {
    try {
      const p = JSON.parse(raw);
      if (p && typeof p === "object") value = { name: typeof p.name === "string" ? p.name : undefined, avatar: typeof p.avatar === "string" ? p.avatar : undefined };
    } catch {}
  }
  cache = { raw, value };
  return value;
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

export function useDemoProfile(): DemoProfile {
  return useSyncExternalStore(subscribe, read, () => null);
}

export function setDemoProfile(patch: { name?: string; avatar?: string | null }) {
  const cur = read() ?? {};
  const next: NonNullable<DemoProfile> = { ...cur };
  if (patch.name !== undefined) next.name = patch.name;
  if (patch.avatar !== undefined) next.avatar = patch.avatar ?? undefined;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
  listeners.forEach((f) => f());
}
