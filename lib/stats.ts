import type { KindMap } from "./kinds";

export type Player = { id: string; name: string; avatar_url: string | null };
export type Drink = { id: string; player_id: string; kind: string; created_at: string };

export type Row = {
  player: Player;
  points: number;
  alcohol: number;
  water: number;
  recent: number;
  badges: string[];
};

export type Totals = {
  drinks: number;
  litres: number;
  pureMl: number;
  byKind: Record<string, number>;
};

export function computeTotals(drinks: Drink[], kinds: KindMap): Totals {
  const byKind: Record<string, number> = {};
  let ml = 0;
  let pure = 0;
  let count = 0;
  for (const d of drinks) {
    const k = kinds[d.kind];
    if (!k) continue;
    byKind[d.kind] = (byKind[d.kind] ?? 0) + 1;
    if (!k.alcohol) continue;
    count++;
    ml += k.ml;
    pure += (k.ml * k.abv) / 100;
  }
  return { drinks: count, litres: ml / 1000, pureMl: pure, byKind };
}

export function computeRows(players: Player[], drinks: Drink[], now: number, kinds: KindMap): Row[] {
  const rows: Row[] = players.map((player) => {
    let points = 0;
    let alcohol = 0;
    let water = 0;
    let recent = 0;
    for (const d of drinks) {
      if (d.player_id !== player.id) continue;
      const k = kinds[d.kind];
      if (!k) continue;
      points += k.points;
      if (k.alcohol) {
        alcohol++;
        if (now > 0 && now - new Date(d.created_at).getTime() < 30 * 60_000) recent++;
      } else water++;
    }
    return { player, points, alcohol, water, recent, badges: [] };
  });
  rows.sort((a, b) => b.points - a.points || a.player.name.localeCompare(b.player.name));

  const active = rows.filter((r) => r.points > 0);
  if (active[0]) active[0].badges.push("top");
  if (active.length > 2) active[active.length - 1].badges.push("quiet");
  const fast = [...rows].sort((a, b) => b.recent - a.recent)[0];
  if (fast && fast.recent >= 2) fast.badges.push("fast");
  for (const r of rows) if (r.water >= 3 && r.water > r.alcohol) r.badges.push("water");
  return rows;
}
