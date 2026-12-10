import { PURE_ML_PER_UNIT, defaultMl, round2, unitsFor, type IconName, type KindMap } from "./kinds";

// What the profile card needs to know about one drink: which, how much, when.
export type MiniDrink = { kind: string; ml?: number | null; created_at: string };

export type KindSlice = { kind: string; label: string; color: string; icon: IconName; count: number; units: number };
export type DaySlice = { key: string; label: string; units: number; count: number };

// Per drink: how many and how many чарки (biggest first). Retired/unknown drinks are skipped.
export function breakdownByKind(drinks: MiniDrink[], kinds: KindMap): KindSlice[] {
  const map = new Map<string, KindSlice>();
  for (const d of drinks) {
    const k = kinds[d.kind];
    if (!k || !k.alcohol) continue;
    const u = unitsFor(k, d.ml ?? defaultMl(k));
    const cur = map.get(d.kind) ?? { kind: d.kind, label: k.label, color: k.color, icon: k.icon, count: 0, units: 0 };
    cur.count++;
    cur.units = round2(cur.units + u);
    map.set(d.kind, cur);
  }
  return [...map.values()].sort((a, b) => b.units - a.units);
}

// Per calendar day (local time), oldest first. For a multi-day event it always shows at least `minDays`
// columns (days without drinks are empty stubs) and at most `maxDays`, ending at the latest day with drinks.
export function breakdownByDay(drinks: MiniDrink[], kinds: KindMap, minDays = 4, maxDays = 6): DaySlice[] {
  const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const totals = new Map<number, { units: number; count: number }>();
  for (const d of drinks) {
    const k = kinds[d.kind];
    if (!k || !k.alcohol) continue;
    const key = midnight(new Date(d.created_at));
    const cur = totals.get(key) ?? { units: 0, count: 0 };
    cur.count++;
    cur.units = round2(cur.units + unitsFor(k, d.ml ?? defaultMl(k)));
    totals.set(key, cur);
  }
  if (totals.size === 0) return [];
  const keys = [...totals.keys()].sort((a, b) => a - b);
  const first = new Date(keys[0]);
  const last = new Date(keys[keys.length - 1]);
  const spanDays = Math.round((keys[keys.length - 1] - keys[0]) / 86_400_000) + 1;
  const count = Math.min(maxDays, Math.max(minDays, spanDays));
  // Start at the first day with drinks, unless that is more than maxDays ago.
  const start = spanDays > maxDays ? new Date(last.getFullYear(), last.getMonth(), last.getDate() - (maxDays - 1)) : first;
  return Array.from({ length: count }, (_, i) => {
    const day = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    const t = totals.get(midnight(day)) ?? { units: 0, count: 0 };
    return {
      key: String(midnight(day)),
      label: `${day.toLocaleDateString("uk-UA", { weekday: "short" })} ${day.getDate()}`,
      units: t.units,
      count: t.count,
    };
  });
}

export const pureAlcoholMl = (units: number) => Math.round(units * PURE_ML_PER_UNIT);
