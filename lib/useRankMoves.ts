"use client";

import { useState } from "react";

export type Move = "up" | "down";
type State = { ranks: Record<string, number>; moves: Record<string, Move> };

const same = (a: Record<string, number>, b: Record<string, number>) => {
  const ka = Object.keys(a);
  return ka.length === Object.keys(b).length && ka.every((k) => a[k] === b[k]);
};

// Remembers where everyone ranked last time and flags who moved up / down in the latest reshuffle. The flags
// stay until the next reshuffle replaces them. Someone entering the list counts as moving up, so every red arrow
// has a green one to go with it.
export function useRankMoves(ranks: Record<string, number>): Record<string, Move> {
  const [state, setState] = useState<State>({ ranks, moves: {} });

  // "Adjusting state while rendering": compare with the previous ranks and record who moved.
  if (!same(state.ranks, ranks)) {
    const moves: Record<string, Move> = {};
    const hadList = Object.keys(state.ranks).length > 0;
    for (const [id, r] of Object.entries(ranks)) {
      const before = state.ranks[id];
      if (before !== undefined && before !== r) moves[id] = r < before ? "up" : "down";
      // Someone who just entered the list (e.g. logged their first drink) climbed in from nowhere. Without this,
      // the people they pushed down would show a red arrow with no green one anywhere. Skipped on the very first
      // load, when everybody is "new".
      else if (before === undefined && hadList) moves[id] = "up";
    }
    setState({ ranks, moves: Object.keys(moves).length > 0 ? moves : state.moves });
  }

  return state.moves;
}
