"use client";

import { useCallback } from "react";

// One voice only: relaxed Ukrainian with English slang mixed in.
const DICT = {
  live: "наживо",
  demoTag: "демо",
  menu: "Меню",
  navBoard: "Лідерборд",
  navMe: "Мій кабінет",
  navAdmin: "Адмін",
  adminOnly: "Тільки для адміна",
  noPlayer: "Відкрий своє персональне посилання, щоб бачити тут профіль",
  openCabinet: "Відкрити кабінет",
  close: "Закрити",
  less: "згорнути",
  pickIcon: "Іконка",
  "stat.drinks": "Напоїв",
  "stat.litres": "Літрів",
  "stat.pure": "Спирту, мл",
  pts: "балів",
  ptsShort: "pts",
  popPts: "+{n}",
  kindsTitle: "Меню напоїв",
  kindsHint: "Додавай, міняй і прибирай напої. Стандартні завжди можна повернути.",
  kindsMock: "Зараз mock-режим: меню зберігається лише в цьому браузері. Гравці й вхід адміна з'являться після підключення Supabase.",
  kindName: "Назва",
  fieldMl: "Об'єм, мл",
  fieldAbv: "Міцність, %",
  fieldPts: "Бали",
  fieldAlc: "Алкоголь",
  addKind: "+ Додати напій",
  saveKinds: "Зберегти",
  resetKinds: "Стандартні",
  confirmResetKinds: "Повернути стандартні напої?",
  needLabel: "У кожного напою має бути назва",
  saved: "Збережено ✓",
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
  yourDash: "Твій кабінет",
  rank: "Місце {r} з {n}",
  chase: "Ще {m} pts, і ти обганяєш {name}",
  leading: "Ти на вершині. Тримай позицію",
  tapHint: "Тапни напій, щоб записати",
  logged: "Записано: {kind}",
  undo: "Скасувати останнє",
  undone: "Останній запис скасовано.",
  photo: "Змінити фото",
  photoOk: "Фото оновлено.",
  invalidLink: "Це посилання не працює. Попроси своє в організатора.",
  loading: "Завантаження...",
  cooldown: "Спокійно, по одному",
  badKind: "Невідомий напій",
  genericErr: "Щось пішло не так",
  adminLabel: "Admin",
  adminLogin: "Вхід для адміна",
  email: "Email",
  password: "Пароль",
  signIn: "Увійти",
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
