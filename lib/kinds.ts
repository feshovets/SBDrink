export type Kind = string;

// Built-in minimalist icon set (see components/DrinkIcon.tsx + docs/icon-guidelines.md).
export const ICON_NAMES = [
  "beer", "whisky", "jager", "wine", "cocktail", "shot",
  "champagne", "highball", "bottle", "can", "mug", "water",
] as const;
export type IconName = (typeof ICON_NAMES)[number];
const isIcon = (x: unknown): x is IconName => (ICON_NAMES as readonly string[]).includes(x as string);

export type KindDef = {
  kind: string;
  label: string;
  icon: IconName;
  color: string;
  ml: number;
  abv: number;
  alcohol: boolean;
  active?: boolean;
};

export type KindMap = Record<string, KindDef>;

// Defaults are always available: "reset" in the admin restores exactly these.
export const DEFAULT_KINDS: KindDef[] = [
  { kind: "beer", label: "Пиво", icon: "beer", color: "#e8a21a", ml: 500, abv: 5, alcohol: true },
  { kind: "whisky", label: "Віскі", icon: "whisky", color: "#b8641c", ml: 50, abv: 40, alcohol: true },
  { kind: "jager", label: "Єгер", icon: "jager", color: "#2f7d4f", ml: 40, abv: 35, alcohol: true },
  { kind: "wine", label: "Вино", icon: "wine", color: "#b3264f", ml: 150, abv: 12, alcohol: true },
  { kind: "gin", label: "Джин", icon: "highball", color: "#3fa7a3", ml: 50, abv: 40, alcohol: true },
  { kind: "champagne", label: "Шампанське", icon: "champagne", color: "#e7c458", ml: 125, abv: 12, alcohol: true },
  { kind: "nalyvka", label: "Наливка", icon: "bottle", color: "#a8203a", ml: 50, abv: 25, alcohol: true },
];

export const toKindMap = (list: KindDef[]): KindMap => Object.fromEntries(list.map((k) => [k.kind, k]));

export function rowToKind(r: Record<string, unknown>): KindDef {
  return {
    kind: String(r.kind),
    label: String(r.label ?? r.kind),
    icon: isIcon(r.icon) ? r.icon : "highball",
    color: String(r.color ?? "#e45a1f"),
    ml: Number(r.volume_ml ?? 0),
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
  volume_ml: k.ml,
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
    ml: 100,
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

// Older saved menus used an emoji field; map them onto the icon set.
export function normalizeKind(k: KindDef): KindDef {
  if (isIcon(k.icon)) return k;
  const byDefault = DEFAULT_KINDS.find((d) => d.kind === k.kind);
  return { ...k, icon: byDefault?.icon ?? "highball" };
}

// Readable accent for icons/text on the dark background.
export const kindTint = (color: string) => `color-mix(in srgb, ${color} 60%, #fff)`;

// Score = "чарки" (shots): 1 unit = a 50 ml shot of 40% = 20 ml of pure alcohol.
// So whisky/gin = 1, beer = 1.25, wine = 0.9. Drinks marked non-alcoholic score 0.
export const PURE_ML_PER_UNIT = 20;
export const unitsOf = (k: Pick<KindDef, "ml" | "abv" | "alcohol">) =>
  k.alcohol ? (k.ml * k.abv) / 100 / PURE_ML_PER_UNIT : 0;
export const round1 = (n: number) => Math.round(n * 10) / 10;
export const fmtUnits = (n: number) => {
  const r = round1(n);
  return Number.isInteger(r) ? String(r) : r.toFixed(1);
};

// Ukrainian plural for the unit: 1 чарка, 2-4 чарки, 5+ чарок; fractions take the genitive singular (1.5 чарки).
export function unitWord(n: number) {
  const r = round1(n);
  if (!Number.isInteger(r)) return "чарки";
  const mod100 = Math.abs(r) % 100;
  const mod10 = mod100 % 10;
  if (mod100 > 10 && mod100 < 20) return "чарок";
  if (mod10 === 1) return "чарка";
  if (mod10 >= 2 && mod10 <= 4) return "чарки";
  return "чарок";
}
