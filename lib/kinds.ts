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
  points: number;
  alcohol: boolean;
  active?: boolean;
};

export type KindMap = Record<string, KindDef>;

// Defaults are always available: "reset" in the admin restores exactly these.
export const DEFAULT_KINDS: KindDef[] = [
  { kind: "beer", label: "Пиво", icon: "beer", color: "#e8a21a", ml: 500, abv: 5, points: 2, alcohol: true },
  { kind: "whisky", label: "Віскі", icon: "whisky", color: "#b8641c", ml: 50, abv: 40, points: 3, alcohol: true },
  { kind: "jager", label: "Єгер", icon: "jager", color: "#2f7d4f", ml: 40, abv: 35, points: 3, alcohol: true },
  { kind: "wine", label: "Вино", icon: "wine", color: "#b3264f", ml: 150, abv: 12, points: 2, alcohol: true },
  { kind: "gin", label: "Джин", icon: "highball", color: "#3fa7a3", ml: 50, abv: 40, points: 3, alcohol: true },
  { kind: "champagne", label: "Шампанське", icon: "champagne", color: "#e7c458", ml: 125, abv: 12, points: 2, alcohol: true },
  { kind: "nalyvka", label: "Наливка", icon: "bottle", color: "#a8203a", ml: 50, abv: 25, points: 2, alcohol: true },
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
    points: Number(r.points ?? 1),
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
  points: k.points,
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
    points: 1,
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
