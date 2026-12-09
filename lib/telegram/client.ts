"use client";

import { useEffect, useState } from "react";
import { hasSupabase } from "../supabase";

export type TelegramClientUser = {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
  language_code?: string;
};

type WebApp = {
  initData: string;
  initDataUnsafe: { user?: TelegramClientUser };
  ready: () => void;
  expand: () => void;
};

declare global {
  interface Window {
    Telegram?: { WebApp?: WebApp };
  }
}

export type TelegramState = {
  ready: boolean;
  isTelegram: boolean;
  initData: string;
  user: TelegramClientUser | null;
};

const MOCK: TelegramState = {
  ready: true,
  isTelegram: true,
  initData: "mock",
  user: { id: 1001, first_name: "Олена", username: "olena_mock" },
};
const LOADING: TelegramState = { ready: false, isTelegram: false, initData: "", user: null };
const SDK_WAIT_MS = 3000;

let started = false;

function readWebApp(): TelegramState | null {
  const app = window.Telegram?.WebApp;
  // Outside Telegram the SDK still defines WebApp but with an empty initData.
  if (!app?.initData) return null;
  if (!started) {
    started = true;
    app.ready();
    app.expand();
  }
  return { ready: true, isTelegram: true, initData: app.initData, user: app.initDataUnsafe.user ?? null };
}

export function useTelegram(): TelegramState {
  const [state, setState] = useState<TelegramState>(LOADING);

  useEffect(() => {
    if (!hasSupabase) return;
    const t0 = Date.now();
    const poll = () => {
      const found = readWebApp();
      if (found) {
        setState(found);
        return true;
      }
      if (Date.now() - t0 > SDK_WAIT_MS) {
        setState({ ...LOADING, ready: true });
        return true;
      }
      return false;
    };
    const t = setInterval(() => {
      if (poll()) clearInterval(t);
    }, 100);
    return () => clearInterval(t);
  }, []);

  return hasSupabase ? state : MOCK;
}
