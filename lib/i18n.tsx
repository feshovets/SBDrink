"use client";

import { useCallback } from "react";

// One voice only: relaxed Ukrainian with English slang mixed in.
const DICT = {
  live: "live 🎄",
  demo: "Демо-режим: додай змінні Supabase, щоб запустити наживо",
  "stat.drinks": "Випито напоїв",
  "stat.litres": "Літрів загалом",
  "stat.pure": "Чистий алкоголь, мл",
  banner: "Christmas vibe",
  level: "Level",
  toLevel: "До level {n}: ще {m} 🍷",
  board: "Хто сьогодні в грі",
  syncing: "Завантажуємо команду...",
  empty: "Тут поки нікого. Попроси адміна додати людей.",
  divider: "Решта команди",
  feed: "Що відбувається",
  feedItem: "{name}: +1 {kind}",
  justNow: "щойно",
  minAgo: "{n} хв тому",
  drinksN: "напоїв: {n}",
  "badge.top": "Santa's favourite",
  "badge.quiet": "Ще розганяється",
  "badge.fast": "Speedrun",
  "badge.water": "Hydration mode",
  "kind.beer": "Пиво",
  "kind.wine": "Вино",
  "kind.cocktail": "Коктейль",
  "kind.shot": "Шот",
  "kind.water": "Вода",
  "short.beer": "Пиво",
  "short.wine": "Вино",
  "short.cocktail": "Коктейль",
  "short.shot": "Шот",
  "short.water": "Вода",
  yourDash: "Твій кабінет",
  rank: "Місце {r} з {n}",
  xp: "{n} XP",
  toLevelXp: "До level {n}: ще {m} XP",
  chase: "Ще {m} XP — і обганяєш {name}",
  leading: "Ти на вершині. Тримай позицію 🎅",
  tapHint: "Тапни напій, щоб записати",
  logged: "Записано: {kind} 🥂",
  undo: "Скасувати останнє",
  undone: "Останній запис скасовано.",
  photo: "Змінити фото",
  photoOk: "Фото оновлено.",
  invalidLink: "Це посилання не працює. Попроси своє в організатора.",
  loading: "Завантаження...",
  cooldown: "Спокійно, по одному 😄",
  badKind: "Невідомий напій",
  genericErr: "Щось пішло не так",
  adminLabel: "Admin",
  adminLogin: "Вхід для адміна",
  email: "Email",
  password: "Пароль",
  signIn: "Увійти",
  needsEnv: "Адмінка працює тільки з Supabase. Зараз увімкнені mock-дані (NEXT_PUBLIC_USE_MOCKS=1).",
  headcount: "Команда і корективи",
  newName: "Ім'я нового гравця",
  onboard: "Додати",
  photoShort: "Фото",
  copyLink: "Копіювати лінк",
  remove: "Видалити",
  confirmRemove: "Видалити {name} разом з усіма записами?",
  reset: "Скинути вечір",
  confirmReset: "Анулювати ВСІ напої для всіх?",
} as const;

export type Key = keyof typeof DICT;
type Vars = Record<string, string | number>;

export function useT() {
  return useCallback((key: Key | (string & {}), vars?: Vars) => {
    let s = (DICT as Record<string, string>)[key] ?? key;
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
    return s;
  }, []);
}
