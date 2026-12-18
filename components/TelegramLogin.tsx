"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { useT } from "@/lib/i18n";
import { BOT_USERNAME } from "@/lib/telegram/bot";
import { useTelegram } from "@/lib/telegram/client";
import { Brand } from "./Brand";

const BOT = BOT_USERNAME;
const noop = () => () => {};

// Why the last widget sign-in bounced (set by /api/auth/telegram/widget as ?login=...).
function useLoginError() {
  return useSyncExternalStore(noop, () => new URLSearchParams(location.search).get("login"), () => null);
}

// Telegram's own "Log in with Telegram" button. It only renders on the domain set for the bot in BotFather
// (/setdomain); after the user confirms in Telegram it redirects to data-auth-url with the signed fields.
function LoginWidget() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el || !BOT) return;
    const s = document.createElement("script");
    s.src = "https://telegram.org/js/telegram-widget.js?22";
    s.async = true;
    s.setAttribute("data-telegram-login", BOT);
    s.setAttribute("data-size", "large");
    s.setAttribute("data-radius", "10");
    s.setAttribute("data-auth-url", `${location.origin}/api/auth/telegram/widget`);
    el.appendChild(s);
    return () => {
      el.replaceChildren();
    };
  }, []);
  return <div ref={box} className="flex min-h-12 justify-center" />;
}

export function TelegramLogin() {
  const t = useT();
  const tg = useTelegram();
  const error = useLoginError();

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
            {BOT ? <LoginWidget /> : <p className="note">{t("loginNotConfigured")}</p>}
            {BOT && (
              <a className="btn-game p-3 text-center" href={`https://t.me/${BOT}`}>
                {t("tgOpenBtn")}
              </a>
            )}
          </>
        )}
      </div>
    </main>
  );
}
