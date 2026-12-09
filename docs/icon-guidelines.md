# Drink icon guidelines

Icons live in `components/DrinkIcon.tsx` (one entry per name in `ICON_NAMES`, `lib/kinds.ts`).
They are tinted in the UI with `currentColor`, so never hard-code a colour in a path.

## Style rules

| Rule | Value |
| --- | --- |
| Grid | 24 × 24 viewBox, 2 px safe margin (live area 2–22) |
| Stroke | 1.75 px, `round` caps and joins, `fill="none"` |
| Colour | `currentColor` only. Single tone, no gradients, no shadows |
| Fills | Avoid. The only allowed fill is a tiny accent dot (r ≤ 0.6), e.g. bubbles |
| Corners | Soft: 1.5–2.5 px radius on container shapes. No sharp miters |
| Detail | One metaphor per icon, 3–5 strokes max. Must read at 16 px |
| Weight | Same optical weight across the set: similar size, centred, base line near y = 20.5 |
| Liquid | Show the drink with one horizontal "level" line, not a filled area |
| Naming | lowercase, one word, matches the drink (`beer`, `whisky`, `champagne`) |

## Current set

beer, whisky, jager, wine, cocktail, shot, champagne, highball, bottle, can, mug, water

## Adding an icon

1. Draw it on the 24 × 24 grid following the rules above.
2. Add the name to `ICON_NAMES` in `lib/kinds.ts`.
3. Add its paths to `PATHS` in `components/DrinkIcon.tsx` (no `<svg>` wrapper, no colours).
4. Open `/admin` → "Меню напоїв" → icon picker and check it next to the others, at normal
   size and squinted. If it looks heavier or lighter than its neighbours, fix the icon.

## Reusable prompt (for an AI assistant or a designer)

> Create a minimalist line icon of **{subject}** for a dark-theme drinks leaderboard.
> Output a single inline SVG, `viewBox="0 0 24 24"`, no width/height.
> Style: outline only, `fill="none"`, `stroke="currentColor"`, `stroke-width="1.75"`,
> `stroke-linecap="round"`, `stroke-linejoin="round"`. Keep a 2 px margin inside the
> canvas, centre the shape, and sit the base near y = 20.5.
> Use 3–5 strokes: the container silhouette, one liquid-level line, and at most one
> signature detail (foam, ice cube, straw, steam, stag antlers). No gradients, no
> shadows, no text, no filled areas (tiny bubble dots r ≤ 0.6 are allowed).
> Corners softly rounded (1.5–2.5 px). It must stay recognisable at 16 px and match the
> visual weight of: beer mug, rocks glass, wine glass, martini, flute, bottle.
> Return only the SVG child elements (`<path>`, `<circle>`, `<rect>`) so they can be
> pasted into `PATHS` in `components/DrinkIcon.tsx`.
