import { defaultMl, round2, unitsFor, usesShots, type KindMap } from "./kinds";
import { BADGE_RULES, assignBadges } from "./badges";

export type Player = { id: string; name: string; avatar_url: string | null };
// `ml` is the poured volume; older entries have none and count as the largest serving.
export type Drink = { id: string; player_id: string; kind: string; created_at: string; ml?: number | null };

export type Row = {
  player: Player;
  units: number;
  alcohol: number;
  badge: string | null;
};

export type Totals = {
  drinks: number;
  litres: number;
  pureMl: number;
  units: number;
  byKind: Record<string, number>;
};

export function computeTotals(drinks: Drink[], kinds: KindMap): Totals {
  const byKind: Record<string, number> = {};
  let ml = 0;
  let pure = 0;
  let units = 0;
  let count = 0;
  for (const d of drinks) {
    const k = kinds[d.kind];
    if (!k) continue;
    byKind[d.kind] = (byKind[d.kind] ?? 0) + 1;
    if (!k.alcohol) continue;
    const poured = d.ml ?? defaultMl(k);
    count++;
    ml += poured;
    pure += (poured * k.abv) / 100;
    units += unitsFor(k, poured);
  }
  return { drinks: count, litres: ml / 1000, pureMl: pure, units: round2(units), byKind };
}

export function computeRows(players: Player[], drinks: Drink[], now: number, kinds: KindMap): Row[] {
  const windowMs = BADGE_RULES.windowHours * 3_600_000;
  const stats = players.map((player) => {
    let units = 0;
    let alcohol = 0;
    let windowUnits = 0;
    let windowBeerMl = 0;
    let windowFifties = 0;
    let recent = 0;
    let shots = 0;
    let strong = 0;
    let weak = 0;
    let lastAt = 0;
    const tried = new Set<string>();
    const counts: Record<string, number> = {};
    for (const d of drinks) {
      if (d.player_id !== player.id) continue;
      const k = kinds[d.kind];
      if (!k) continue;
      const poured = d.ml ?? defaultMl(k);
      const at = new Date(d.created_at).getTime();
      const age = now > 0 ? now - at : Infinity;
      const inWindow = age <= windowMs;
      units += unitsFor(k, poured);
      counts[d.kind] = (counts[d.kind] ?? 0) + 1;
      if (inWindow) windowUnits += unitsFor(k, poured);
      if (!k.alcohol) continue;
      alcohol++;
      tried.add(d.kind);
      lastAt = Math.max(lastAt, at);
      if (age < BADGE_RULES.fastWindowMin * 60_000) recent++;
      if (usesShots(k)) shots++;
      if (k.abv >= BADGE_RULES.strongAbv) strong++;
      else weak++;
      if (inWindow && d.kind === "beer") windowBeerMl += poured;
      if (inWindow && poured === 50) windowFifties++; // full 50 ml pours only
    }
    return {
      player,
      units: round2(units),
      alcohol,
      windowUnits: round2(windowUnits),
      windowBeerMl,
      windowFifties,
      shots,
      recent,
      lastAt,
      counts,
      kindsTried: tried.size,
      strongOnly: strong >= BADGE_RULES.noChaserCount && weak === 0,
    };
  });
  stats.sort((a, b) => b.units - a.units || a.player.name.localeCompare(b.player.name));

  const order = Object.keys(kinds);
  const latestAt = Math.max(0, ...stats.map((r) => r.lastAt));
  // Ties share a rank (1, 1, 3). Titles are unique: assigned across everyone at once.
  const badges = assignBadges(
    stats.map((r) => ({
      units: r.units,
      rank: stats.findIndex((x) => x.units === r.units) + 1,
      windowUnits: r.windowUnits,
      windowBeerMl: r.windowBeerMl,
      windowFifties: r.windowFifties,
      shots: r.shots,
      drinks: r.alcohol,
      counts: r.counts,
      kindsTried: r.kindsTried,
      favourite:
        Object.entries(r.counts).sort((a, b) => b[1] - a[1] || order.indexOf(a[0]) - order.indexOf(b[0]))[0]?.[0] ?? null,
      recent: r.recent,
      strongOnly: r.strongOnly,
      quietMin: now > 0 && r.lastAt > 0 ? Math.max(0, (now - r.lastAt) / 60_000) : 0,
      isLatest:
        now > 0 && r.lastAt > 0 && r.lastAt === latestAt && (now - latestAt) / 60_000 <= BADGE_RULES.moreWithinMin,
    })),
  );
  return stats.map((r, i) => ({ player: r.player, units: r.units, alcohol: r.alcohol, badge: badges[i] }));
}
