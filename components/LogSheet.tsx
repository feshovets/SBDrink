"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { AnimatePresence, motion, useDragControls } from "framer-motion";
import { getBrowserClient, hasSupabase } from "@/lib/supabase";
import { TOKEN_KEY } from "@/lib/token";
import { useTelegram } from "@/lib/telegram/client";
import { LOG_LABELS_FUN, LOG_LABEL_CLEAR, useT } from "@/lib/i18n";
import { PlayerView } from "./PlayerView";

const noop = () => () => {};

// Button label: plain on the very first visit, a random fun one after the sheet has been used.
const SEEN_KEY = "sbd.logSeen";
let currentLabel: string | null = null;
const labelListeners = new Set<() => void>();
const hasUsedLog = () => {
  try {
    return localStorage.getItem(SEEN_KEY) === "1";
  } catch {
    return false;
  }
};
const rollLabel = (prev: string | null) => {
  const pool = LOG_LABELS_FUN.filter((l) => l !== prev);
  return pool[Math.floor(Math.random() * pool.length)];
};
const getLabel = () => (currentLabel ??= hasUsedLog() ? rollLabel(null) : LOG_LABEL_CLEAR);
const getServerLabel = () => LOG_LABEL_CLEAR;
const subscribeLabel = (cb: () => void) => {
  labelListeners.add(cb);
  return () => {
    labelListeners.delete(cb);
  };
};
function markUsedAndReroll() {
  try {
    localStorage.setItem(SEEN_KEY, "1");
  } catch {}
  currentLabel = rollLabel(currentLabel);
  labelListeners.forEach((f) => f());
}
const useMounted = () => useSyncExternalStore(noop, () => true, () => false);

// The interactive drink tiles for whoever is using the app (mock demo user, Telegram user, or link token).
function LogContent({ onDone }: { onDone: () => void }) {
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
  if (!hasSupabase) body = <PlayerView token="demo" embedded onDone={onDone} />;
  else if (tg.initData) body = <PlayerView initData={tg.initData} embedded onDone={onDone} />;
  else if (token) body = <PlayerView token={token} embedded onDone={onDone} />;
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
  const dragControls = useDragControls();
  const label = useSyncExternalStore(subscribeLabel, getLabel, getServerLabel);
  const close = () => {
    setOpen(false);
    markUsedAndReroll();
  };

  useEffect(() => {
    if (!open) return;
    const main = document.querySelector("main");
    main?.setAttribute("inert", "");
    const raf = requestAnimationFrame(() => sheetRef.current?.focus());
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      markUsedAndReroll();
    };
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
          className="pointer-events-auto mx-auto flex h-14 w-full max-w-md items-center justify-center gap-3 rounded-full bg-[#f4ece6] text-base font-bold text-[#180c07] shadow-[0_10px_28px_rgba(0,0,0,0.5)] transition-transform active:scale-[0.97]"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-sb-orange text-white">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden>
              <path d="M12 5v14M5 12h14" />
            </svg>
          </span>
          {label}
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
                className="fixed inset-x-0 bottom-0 z-[101] mx-auto flex max-h-[92vh] max-w-md flex-col rounded-t-2xl border-2 border-b-0 border-white/15 bg-[#1c0f09] shadow-[0_-12px_40px_rgba(0,0,0,0.55)] outline-none"
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={{ type: "spring", damping: 34, stiffness: 340 }}
                drag="y"
                dragListener={false}
                dragControls={dragControls}
                dragConstraints={{ top: 0, bottom: 0 }}
                dragElastic={{ top: 0, bottom: 0.6 }}
                onDragEnd={(_, info) => {
                  if (info.offset.y > 90 || info.velocity.y > 500) close();
                }}
              >
                {/* Fixed header: the close button never scrolls away. Only the header starts a drag-to-dismiss. */}
                <div
                  className="shrink-0 touch-none border-b border-white/10 px-4 pb-3 pt-2"
                  onPointerDown={(e) => dragControls.start(e)}
                >
                  <div className="mx-auto mb-2 h-1.5 w-10 rounded-full bg-white/25" />
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-lg font-extrabold">{t("logBtn")}</p>
                    <button
                      onClick={close}
                      onPointerDown={(e) => e.stopPropagation()}
                      className="flex h-11 items-center gap-2 rounded-full border border-white/30 bg-white/15 pl-3 pr-4 text-sm font-bold text-white"
                    >
                      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden>
                        <path d="M6 6l12 12M18 6 6 18" />
                      </svg>
                      {t("close")}
                    </button>
                  </div>
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
                <LogContent onDone={close} />
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}
