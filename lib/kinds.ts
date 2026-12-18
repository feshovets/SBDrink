export type Kind = string;

// Built-in minimalist icon set (see components/DrinkIcon.tsx + docs/icon-guidelines.md).
export const ICON_NAMES = [
  "beer", "whisky", "jager", "wine", "cocktail", "shot",
  "champagne", "highball", "bottle", "can", "mug", "water",
] as const;
export type IconName = (typeof ICON_NAMES)[number];
const isIcon = (x: unknown): x is IconName => (ICON_NAMES as readonly string[]).includes(x as string);

// A serving size people can pick when logging a drink (e.g. "½ чарки" = 25 ml, "0.5 л" = 500 ml).
export type Measure = { label: string; ml: number };

export type KindDef = {
  kind: string;
  label: string;
  icon: IconName;
  color: string;
  measures: Measure[];
  abv: number;
  alcohol: boolean;
  active?: boolean;
};

export type KindMap = Record<string, KindDef>;

const SHOT: Measure[] = [
  { label: "½ чарки", ml: 25 },
  { label: "1 чарка", ml: 50 },
];
const GLASS: Measure[] = [
  { label: "150 мл", ml: 150 },
  { label: "250 мл", ml: 250 },
];

// Defaults are always available: "reset" in the admin restores exactly these.
export const DEFAULT_KINDS: KindDef[] = [
  { kind: "beer", label: "Пиво", icon: "beer", color: "#e8a21a", measures: [{ label: "0.33 л", ml: 330 }, { label: "0.5 л", ml: 500 }], abv: 5, alcohol: true },
  { kind: "whisky", label: "Віскі", icon: "whisky", color: "#b8641c", measures: SHOT, abv: 40, alcohol: true },
  { kind: "tequila", label: "Текіла", icon: "shot", color: "#9fb83a", measures: SHOT, abv: 40, alcohol: true },
  { kind: "jager", label: "Єгер", icon: "jager", color: "#2f7d4f", measures: SHOT, abv: 35, alcohol: true },
  { kind: "wine", label: "Вино", icon: "wine", color: "#b3264f", measures: GLASS, abv: 12, alcohol: true },
  { kind: "champagne", label: "Шампанське", icon: "champagne", color: "#e7c458", measures: GLASS, abv: 12, alcohol: true },
  { kind: "nalyvka", label: "Наливка", icon: "bottle", color: "#a8203a", measures: SHOT, abv: 25, alcohol: true },
  { kind: "juice", label: "Сік", icon: "highball", color: "#f28b30", measures: [{ label: "200 мл", ml: 200 }, { label: "300 мл", ml: 300 }], abv: 0, alcohol: false },
];

function parseMeasures(x: unknown): Measure[] | null {
  if (!Array.isArray(x)) return null;
  const list = x
    .filter((m) => m && typeof m.ml === "number" && m.ml > 0)
    .map((m) => ({ label: String(m.label ?? `${m.ml} мл`), ml: Number(m.ml) }));
  return list.length ? list : null;
}
const legacyMeasures = (ml: number): Measure[] => [{ label: `${ml || 100} мл`, ml: ml || 100 }];

export const toKindMap = (list: KindDef[]): KindMap => Object.fromEntries(list.map((k) => [k.kind, k]));

export function rowToKind(r: Record<string, unknown>): KindDef {
  return {
    kind: String(r.kind),
    label: String(r.label ?? r.kind),
    icon: isIcon(r.icon) ? r.icon : "highball",
    color: String(r.color ?? "#e45a1f"),
    measures: parseMeasures(r.measures) ?? legacyMeasures(Number(r.volume_ml ?? 0)),
    abv: Number(r.abv ?? 0),
    alcohol: Boolean(r.is_alcohol ?? true),
    active: r.active === undefined ? true : Boolean(r.active),
  };
}

export const kindToRow = (k: KindDef, sort: number) => ({
  kind: k.kind,
  label: k.label,
  icon: k.icon,
  color: k.color,
  measures: k.measures,
  abv: k.abv,
  is_alcohol: k.alcohol,
  active: true,
  sort,
});

export function newKind(): KindDef {
  return {
    kind: `k_${Math.random().toString(36).slice(2, 8)}`,
    label: "",
    icon: "highball",
    color: "#e45a1f",
    measures: [
      { label: "100 мл", ml: 100 },
      { label: "200 мл", ml: 200 },
    ],
    abv: 10,
    alcohol: true,
  };
}

function luminance(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// Tile background + text colour: light drinks (beer, champagne) get dark text,
// everything else white text on a darkened gradient, so labels stay >= 4.5:1.
export function kindTileStyle(color: string): { backgroundImage: string; color: string } {
  if (/^#[0-9a-f]{6}$/i.test(color) && luminance(color) > 0.3) {
    return {
      backgroundImage: `linear-gradient(180deg, ${color}, color-mix(in srgb, ${color} 82%, #000))`,
      color: "#1f1008",
    };
  }
  return {
    backgroundImage: `linear-gradient(180deg, color-mix(in srgb, ${color} 88%, #000), color-mix(in srgb, ${color} 45%, #000))`,
    color: "#fff",
  };
}

// Older saved menus used an emoji field and a single volume; map them onto the icon + measures model.
export function normalizeKind(k: KindDef & { ml?: number }): KindDef {
  const byDefault = DEFAULT_KINDS.find((d) => d.kind === k.kind);
  const { ml: legacyMl, ...rest } = k;
  return {
    ...rest,
    icon: isIcon(k.icon) ? k.icon : (byDefault?.icon ?? "highball"),
    measures: parseMeasures(k.measures) ?? byDefault?.measures ?? legacyMeasures(legacyMl ?? 0),
  };
}

// Readable accent for icons/text on the dark background.
export const kindTint = (color: string) => `color-mix(in srgb, ${color} 60%, #fff)`;

// ---- Canonical units -------------------------------------------------------------------------
// Score = "чарки" (shots). 1 unit = 1 чарка = 50 ml of a 40% drink = 20 ml of pure alcohol.
// Every logged serving is rounded to the nearest quarter, so scores stay clean and add up exactly:
//   ½ чарки = 0.5 · 1 чарка = 1 · beer 0.33 л = 0.75 · beer 0.5 л = 1.25 · wine 150 мл = 1 · wine 250 мл = 1.5
// Drinks marked non-alcoholic score 0.
export const PURE_ML_PER_UNIT = 20;
export const UNIT_STEP = 0.25;
export function unitsFor(k: Pick<KindDef, "abv" | "alcohol">, ml: number) {
  if (!k.alcohol || k.abv <= 0 || ml <= 0) return 0;
  const exact = (ml * k.abv) / 100 / PURE_ML_PER_UNIT;
  return Math.max(UNIT_STEP, Math.round(exact / UNIT_STEP) * UNIT_STEP);
}
// A drink logged without an explicit volume (older data, admin +/-) counts as its largest serving.
export const defaultMl = (k: Pick<KindDef, "measures">) => Math.max(...k.measures.map((m) => m.ml));

// Spirits are served in чарки; beer, wine and the like are served (and shown) in ml / litres, never in чарки.
export const usesShots = (k: Pick<KindDef, "measures">) => k.measures.some((m) => /чарк/i.test(m.label));
export const fmtVolume = (ml: number) => (ml >= 1000 ? `${parseFloat((ml / 1000).toFixed(2))} л` : `${Math.round(ml)} мл`);

export const round2 = (n: number) => Math.round(n * 100) / 100;
export const fmtUnits = (n: number) => {
  const r = round2(n);
  return Number.isInteger(r) ? String(r) : String(parseFloat(r.toFixed(2)));
};

// Ukrainian plural for the unit: 1 чарка, 2-4 чарки, 5+ чарок; fractions take the genitive singular (1.25 чарки).
export function unitWord(n: number) {
  const r = round2(n);
  if (!Number.isInteger(r)) return "чарки";
  const mod100 = Math.abs(r) % 100;
  const mod10 = mod100 % 10;
  if (mod100 > 10 && mod100 < 20) return "чарок";
  if (mod10 === 1) return "чарка";
  if (mod10 >= 2 && mod10 <= 4) return "чарки";
  return "чарок";
}
