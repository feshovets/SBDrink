"use client";

import { useCallback } from "react";

// One voice only: relaxed Ukrainian with English slang mixed in.
const DICT = {
  live: "наживо",
  demoTag: "демо",
  navAdmin: "Адмін",
  logBtn: "Записати напій",
  noPlayer: "Відкрий своє персональне посилання, щоб бачити тут профіль",
  close: "Закрити",
  moreDrinks: "Ще напої: {n}",
  removeKind: "Видалити напій",
  colorLabel: "Колір",
  pickIcon: "Іконка",
  "stat.people": "Людей",
  "stat.drinks": "Напоїв",
  "stat.units": "Чарок",
  "stat.litres": "Літрів",
  popPts: "+{n}",
  kindsTitle: "Меню напоїв",
  kindsHint: "Додавай, міняй і прибирай напої. Стандартні завжди можна повернути.",
  kindsMock: "Зараз mock-режим: меню зберігається лише в цьому браузері. Гравці й вхід адміна з'являться після підключення Supabase.",
  kindName: "Назва",
  fieldMl: "Об'єм, мл",
  fieldAbv: "Міцність, %",
  unitsHint: "≈ {n} {u} за порцію",
  fieldAlc: "Алкоголь",
  addKind: "+ Додати напій",
  saveKinds: "Зберегти",
  resetKinds: "Стандартні",
  confirmResetKinds: "Повернути стандартні напої?",
  needLabel: "У кожного напою має бути назва",
  saved: "Збережено ✓",
  board: "Хто в грі",
  soberTeam: "Команда сочків",
  noDrinkersYet: "Поки що всі в команді сочків. Перший келих — за тобою!",
  syncing: "Завантажуємо команду...",
  empty: "Тут поки нікого. Попроси адміна додати людей.",
  divider: "Решта команди",
  feed: "Що відбувається",
  feedItem: "{name}: +1 {kind}",
  justNow: "щойно",
  minAgo: "{n} хв тому",
  hoursAgo: "{n} год тому",
  daysAgo: "{n} дн тому",
  yourDash: "Твій кабінет",
  rank: "Місце {r} з {n}",
  chase: "Ще {m} {u}, і ти обганяєш {name}",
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
  adminLabel: "Адмін",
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
  tgOpenTitle: "Відкрий це в Telegram",
  tgOpenHint: "Вхід працює через Telegram Mini App. Відкрий бота і тапни меню.",
  tgOpenBtn: "Відкрити бота",
  tgAuthErr: "Не вдалося увійти через Telegram. Закрий і відкрий застосунок ще раз.",
  onbTitle: "Як тебе показувати в таблиці?",
  onbHint: "Ім'я і фото підтягнули з Telegram. Ім'я можна змінити.",
  onbContinue: "Продовжити",
  onbNameErr: "Ім'я: від 1 до 40 символів",
} as const;

export type Key = keyof typeof DICT;

// Log button: the plain label on a first visit (so it is obvious where to tap), then these rotate.
export const LOG_LABEL_CLEAR = DICT.logBtn;
export const LOG_LABELS_FUN = ["Ще по одній!", "Наливай!", "Будьмо!", "Cheers!", "За Різдво!", "Вмазати!"] as const;
type Vars = Record<string, string | number>;

export function useT() {
  return useCallback((key: Key | (string & {}), vars?: Vars) => {
    let s = (DICT as Record<string, string>)[key] ?? key;
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
    return s;
  }, []);
}
