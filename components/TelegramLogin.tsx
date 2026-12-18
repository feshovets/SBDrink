"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useT } from "@/lib/i18n";
import { BOT_USERNAME } from "@/lib/telegram/bot";
import { useTelegram } from "@/lib/telegram/client";
import { Brand } from "./Brand";

const BOT = BOT_USERNAME;
const noop = () => () => {};

// Why the last sign-in bounced (set by /api/auth/telegram/widget as ?login=...).
function useLoginError() {
  return useSyncExternalStore(noop, () => new URLSearchParams(location.search).get("login"), () => null);
}

// Telegram's login page returns here with the signed user as base64 JSON in #tgAuthResult=... (a fragment,
// so it never reaches any server log). Hand it to the server, which checks the signature and sets the cookie.
function useAuthResult() {
  useEffect(() => {
    const m = location.hash.match(/tgAuthResult=([A-Za-z0-9_\-+/=]+)/);
    if (!m) return;
    history.replaceState(null, "", location.pathname + location.search);
    try {
      const b64 = m[1].replace(/-/g, "+").replace(/_/g, "/");
      const json = new TextDecoder().decode(Uint8Array.from(atob(b64.padEnd(Math.ceil(b64.length / 4) * 4, "=")), (c) => c.charCodeAt(0)));
      const data = JSON.parse(json) as Record<string, unknown>;
      const q = new URLSearchParams();
      for (const [k, v] of Object.entries(data)) if (typeof v === "string" || typeof v === "number") q.set(k, String(v));
      location.replace(`/api/auth/telegram/widget?${q}`);
    } catch {
      location.replace("/?login=invalid");
    }
  }, []);
}

function PlaneIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="currentColor" aria-hidden>
      <path d="M21.9 4.6 18.7 19.7c-.2 1.1-.9 1.3-1.8.8l-4.9-3.6-2.4 2.3c-.3.3-.5.5-1 .5l.4-5 9-8.2c.4-.3-.1-.5-.6-.2L6.3 13.3l-4.8-1.5c-1-.3-1.1-1 .2-1.5L20.5 3c.9-.3 1.7.2 1.4 1.6Z" />
    </svg>
  );
}

export function TelegramLogin() {
  const t = useT();
  const tg = useTelegram();
  const error = useLoginError();
  useAuthResult();

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-6 p-6 text-white">
      <div className="flex justify-center">
        <Brand />
      </div>
      <div className="panel flex flex-col gap-4 p-5">
        {tg.isTelegram ? (
          // Inside the Mini App, initData was refused (expired, or the player was deactivated).
          <p className="note">{t("tgAuthErr")}</p>
        ) : (
          <>
            <p className="text-2xl font-extrabold">{t("loginTitle")}</p>
            <p className="note">{t("loginHint")}</p>
            {error && <p className="text-sm font-semibold text-gold">{t(error === "inactive" ? "loginInactive" : "loginFailed")}</p>}
            <a className="btn-game btn-primary flex min-h-12 items-center justify-center gap-2 p-3" href="/api/auth/telegram/start">
              <PlaneIcon />
              {t("loginBtn")}
            </a>
            {BOT && (
              <a className="btn-game min-h-12 p-3 text-center" href={`https://t.me/${BOT}`}>
                {t("tgOpenBtn")}
              </a>
            )}
          </>
        )}
      </div>
    </main>
  );
}
