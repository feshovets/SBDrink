export type Kind = "beer" | "wine" | "cocktail" | "shot" | "water";

export const KINDS: Record<
  Kind,
  { label: string; short: string; ml: number; abv: number; points: number; alcohol: boolean }
> = {
  beer: { label: "Beer", short: "Beer", ml: 500, abv: 5, points: 2, alcohol: true },
  wine: { label: "Wine", short: "Wine", ml: 150, abv: 12, points: 2, alcohol: true },
  cocktail: { label: "Cocktail", short: "Cocktail", ml: 200, abv: 15, points: 3, alcohol: true },
  shot: { label: "Shot", short: "Shot", ml: 40, abv: 40, points: 3, alcohol: true },
  water: { label: "Water", short: "Water", ml: 300, abv: 0, points: 1, alcohol: false },
};

export const KIND_LIST = Object.keys(KINDS) as Kind[];
