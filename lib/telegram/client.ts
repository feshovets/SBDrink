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
  // Newer clients only (Bot API 6.1+ / 7.7+): always feature-detect before calling.
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
  setBottomBarColor?: (color: string) => void;
  disableVerticalSwipes?: () => void;
  HapticFeedback?: { notificationOccurred?: (type: "error" | "success" | "warning") => void };
};

// Matches the page background (themeColor in app/layout.tsx) so Telegram's own bars blend in.
const TG_BG = "#180c07";

// Best effort: an older client without a method just keeps its defaults.
function styleTelegramChrome(app: WebApp) {
  try {
    app.setHeaderColor?.(TG_BG);
    app.setBackgroundColor?.(TG_BG);
    app.setBottomBarColor?.(TG_BG);
    app.disableVerticalSwipes?.(); // swiping down inside the app must scroll it, not collapse the Mini App
  } catch {}
}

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
    styleTelegramChrome(app);
  }
  return { ready: true, isTelegram: true, initData: app.initData, user: app.initDataUnsafe.user ?? null };
}

export function useTelegram(): TelegramState {
  const [state, setState] = useState<TelegramState>(LOADING);

  useEffect(() => {
    if (!hasSupabase) return;
    // Telegram launches a Mini App with #tgWebAppData=... in the URL, and its SDK keeps it in sessionStorage
    // for later navigations. Without either this is a plain browser: answer now instead of waiting for the SDK.
    let launched = location.hash.includes("tgWebAppData");
    try {
      // The SDK writes this key in any browser ("{}"), so only its contents count.
      launched ||= (sessionStorage.getItem("__telegram__initParams") ?? "").includes("tgWebAppData");
    } catch {}
    if (!launched) {
      const id = setTimeout(() => setState({ ...LOADING, ready: true }), 0);
      return () => clearTimeout(id);
    }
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
