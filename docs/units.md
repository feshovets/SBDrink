# Units ("чарки") and serving sizes

The score on the leaderboard is measured in **чарки** (shots), so it means the same thing to everyone.

## The canonical unit

> **1 чарка = 50 мл міцного напою (40%) = 20 мл чистого спирту.**

For any serving: `units = volume_ml × ABV% ÷ 100 ÷ 20`, then **rounded to the nearest ¼**
(minimum ¼ for an alcoholic drink; non-alcoholic drinks score 0). Quarter steps keep scores clean and
make totals add up exactly. The code lives in `lib/kinds.ts` (`PURE_ML_PER_UNIT`, `unitsFor`).

## Default servings

| Drink | ABV | Servings | Units |
| --- | --- | --- | --- |
| Пиво | 5% | 0.33 л · 0.5 л | 0.75 · 1.25 |
| Віскі, Текіла, Джин | 40% | ½ чарки (25 мл) · 1 чарка (50 мл) | 0.5 · 1 |
| Єгер | 35% | ½ чарки · 1 чарка | 0.5 · 1 |
| Наливка | 25% | ½ чарки · 1 чарка | 0.25 · 0.75 |
| Вино, Шампанське | 12% | 150 мл · 250 мл | 1 · 1.5 |

## How it is stored

- Each logged drink stores the **volume that was actually poured** (`drinks.volume_ml`), so changing a
  drink's servings later never rewrites history. An entry without a volume (older data, admin +/-)
  counts as the drink's largest serving.
- The server only accepts volumes that belong to that drink's serving list.
- Servings and ABV are editable per drink in `/admin` → "Меню напоїв"; the editor shows the units of
  each serving live.

## Logging flow (anti double-log)

1. Pick a drink → 2. pick a serving → 3. confirmation with a big **Скасувати**.
Every new screen ignores taps for ~0.45 s, a request in flight blocks a second one, and the same
drink is locked for 15 s after it is logged (also after the sheet is closed and reopened).
The server additionally refuses a second drink within 20 s.
