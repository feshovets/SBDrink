import { PURE_ML_PER_UNIT, defaultMl, round2, unitsFor, usesShots, type IconName, type KindMap } from "./kinds";

// What the profile card needs to know about one drink: which, how much, when.
export type MiniDrink = { kind: string; ml?: number | null; created_at: string };

export type KindSlice = { kind: string; label: string; color: string; icon: IconName; count: number; units: number; ml: number; shots: boolean };

// Per drink: how many and how many чарки (biggest first). Retired/unknown drinks are skipped.
export function breakdownByKind(drinks: MiniDrink[], kinds: KindMap): KindSlice[] {
  const map = new Map<string, KindSlice>();
  for (const d of drinks) {
    const k = kinds[d.kind];
    if (!k || !k.alcohol) continue;
    const u = unitsFor(k, d.ml ?? defaultMl(k));
    const cur = map.get(d.kind) ?? { kind: d.kind, label: k.label, color: k.color, icon: k.icon, count: 0, units: 0, ml: 0, shots: usesShots(k) };
    cur.count++;
    cur.ml += d.ml ?? defaultMl(k);
    cur.units = round2(cur.units + u);
    map.set(d.kind, cur);
  }
  return [...map.values()].sort((a, b) => b.units - a.units);
}

export const pureAlcoholMl = (units: number) => Math.round(units * PURE_ML_PER_UNIT);
