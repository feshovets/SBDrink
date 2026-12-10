"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { getBrowserClient, hasSupabase } from "@/lib/supabase";
import { TOKEN_KEY } from "@/lib/token";
import { useTelegram } from "@/lib/telegram/client";
import { useT } from "@/lib/i18n";
import { PlayerView } from "./PlayerView";

const noop = () => () => {};
const useMounted = () => useSyncExternalStore(noop, () => true, () => false);

// The interactive drink tiles for whoever is using the app (mock demo user, Telegram user, or link token).
function LogContent() {
  const t = useT();
  const tg = useTelegram();
  const [token] = useState<string | null>(() => {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  });
  const [admin, setAdmin] = useState(!hasSupabase); // mock mode: the demo user is an admin

  useEffect(() => {
    if (!hasSupabase) return;
    let alive = true;
    getBrowserClient()
      .auth.getSession()
      .then(({ data }) => {
        if (alive) setAdmin(Boolean(data.session));
      });
    return () => {
      alive = false;
    };
  }, []);

  let body: React.ReactNode;
  if (!hasSupabase) body = <PlayerView token="demo" embedded />;
  else if (tg.initData) body = <PlayerView initData={tg.initData} embedded />;
  else if (token) body = <PlayerView token={token} embedded />;
  else body = <p className="note px-1 py-4">{tg.ready ? t("noPlayer") : t("loading")}</p>;

  return (
    <>
      {body}
      {admin && (
        <Link href="/admin" className="mt-2 flex min-h-11 items-center justify-center text-sm font-semibold text-white/65 underline">
          {t("navAdmin")}
        </Link>
      )}
    </>
  );
}

// Mobile-only sticky "log" button + the bottom sheet it opens. Desktop is a read-only dashboard.
export function LogSheet() {
  const t = useT();
  const mounted = useMounted();
  const [open, setOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const close = () => setOpen(false);

  useEffect(() => {
    if (!open) return;
    const main = document.querySelector("main");
    main?.setAttribute("inert", "");
    const raf = requestAnimationFrame(() => sheetRef.current?.focus());
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const btn = btnRef.current;
    return () => {
      main?.removeAttribute("inert");
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
      btn?.focus();
    };
  }, [open]);

  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 bg-gradient-to-t from-[#120804] via-[#120804]/85 to-transparent px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-8 md:hidden">
        <button
          ref={btnRef}
          onClick={() => setOpen(true)}
          className="btn-game btn-primary pointer-events-auto mx-auto flex h-14 w-full max-w-md items-center justify-center gap-2 text-lg"
        >
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
            <path d="M12 5v14M5 12h14" />
          </svg>
          {t("logBtn")}
        </button>
      </div>

      {mounted &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.div
                key="backdrop"
                className="fixed inset-0 z-[100] bg-black/65"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={close}
              />
            )}
            {open && (
              <motion.div
                key="sheet"
                ref={sheetRef}
                tabIndex={-1}
                role="dialog"
                aria-modal="true"
                aria-label={t("logBtn")}
                className="fixed inset-x-0 bottom-0 z-[101] mx-auto max-h-[92vh] max-w-md overflow-y-auto rounded-t-2xl border-2 border-b-0 border-white/15 bg-[#1c0f09] px-4 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-[0_-12px_40px_rgba(0,0,0,0.55)] outline-none"
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={{ type: "spring", damping: 34, stiffness: 340 }}
                drag="y"
                dragConstraints={{ top: 0, bottom: 0 }}
                dragElastic={{ top: 0, bottom: 0.6 }}
                onDragEnd={(_, info) => {
                  if (info.offset.y > 90 || info.velocity.y > 500) close();
                }}
              >
                <div className="relative mb-3 flex h-11 items-center justify-center">
                  <div className="h-1.5 w-10 rounded-full bg-white/25" />
                  <button
                    aria-label={t("close")}
                    onClick={close}
                    className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center rounded-full text-white/80"
                  >
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                      <path d="M6 6l12 12M18 6 6 18" />
                    </svg>
                  </button>
                </div>
                <LogContent />
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}
