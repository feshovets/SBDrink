"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useDragControls } from "framer-motion";
import { hasSupabase } from "@/lib/supabase";
import { TOKEN_KEY } from "@/lib/token";
import { useTelegram } from "@/lib/telegram/client";
import { LOG_LABELS_FUN, LOG_LABEL_CLEAR, useT } from "@/lib/i18n";
import { PlayerView } from "./PlayerView";
import { SizeSwitch } from "./SizeSwitch";
import { resetPortion } from "@/lib/portion";

const noop = () => () => {};

// >= 768px the log panel is a centered dialog; below that it is a bottom drawer.
const DESKTOP = "(min-width: 768px)";
function useDesktop() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(DESKTOP);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(DESKTOP).matches,
    () => false,
  );
}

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

  let body: React.ReactNode;
  if (!hasSupabase) body = <PlayerView token="demo" embedded onDone={onDone} />;
  else if (tg.initData) body = <PlayerView initData={tg.initData} embedded onDone={onDone} />;
  else if (token) body = <PlayerView token={token} embedded onDone={onDone} />;
  else body = <p className="note px-1 py-4">{tg.ready ? t("noPlayer") : t("loading")}</p>;

  return body;
}

// Sticky "log" button + the panel it opens: a bottom drawer on phones, a centered dialog on desktop.
export function LogSheet() {
  const t = useT();
  const mounted = useMounted();
  const desktop = useDesktop();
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
      {/* Phones: pinned to the bottom. Desktop: on the header line, top right, scrolling away with the page. */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 bg-gradient-to-t from-[#120804] via-[#120804]/85 to-transparent px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-8 md:absolute md:bottom-auto md:top-[46px] md:bg-none md:p-0">
        <div className="mx-auto md:flex md:w-full md:max-w-[1200px] md:justify-end md:px-10 lg:max-w-[1360px] lg:px-12 min-[1920px]:max-w-[1680px] min-[1920px]:px-16">
        <button
          ref={btnRef}
          onClick={() => {
            resetPortion(); // M by default every time the drawer opens
            setOpen(true);
          }}
          className="pointer-events-auto mx-auto flex h-14 w-full max-w-md items-center justify-center gap-3 rounded-full bg-[#f4ece6] text-base font-bold text-[#180c07] shadow-[0_10px_28px_rgba(0,0,0,0.5)] transition-transform active:scale-[0.97] md:mx-0 md:h-11 md:w-auto md:max-w-none md:gap-2.5 md:pl-1.5 md:pr-5 md:text-sm md:shadow-[0_6px_18px_rgba(0,0,0,0.4)]"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-sb-orange text-white md:h-8 md:w-8">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden>
              <path d="M12 5v14M5 12h14" />
            </svg>
          </span>
          {label}
        </button>
        </div>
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
                key="panel-wrap"
                className="pointer-events-none fixed inset-0 z-[101] flex items-end justify-center md:items-center md:p-6"
                initial={false}
              >
                <motion.div
                  ref={sheetRef}
                  tabIndex={-1}
                  role="dialog"
                  aria-modal="true"
                  aria-label={t("logBtn")}
                  // A fixed height (dynamic viewport units, so mobile browser bars don't break it) means the
                  // panel never jumps in size when you switch tabs or screens; only its content scrolls.
                  className="pointer-events-auto relative flex h-[82dvh] w-full max-w-md flex-col rounded-t-2xl border-2 border-b-0 border-white/15 bg-[#1c0f09] shadow-[0_-12px_40px_rgba(0,0,0,0.55)] outline-none md:h-[min(720px,86vh)] md:rounded-2xl md:border-b-2 md:shadow-[0_24px_60px_rgba(0,0,0,0.6)]"
                  initial={desktop ? { opacity: 0, scale: 0.96, y: 16 } : { y: "100%" }}
                  animate={desktop ? { opacity: 1, scale: 1, y: 0 } : { y: 0 }}
                  exit={desktop ? { opacity: 0, scale: 0.97, y: 8 } : { y: "100%" }}
                  transition={{ type: "spring", damping: 34, stiffness: 340 }}
                  drag={desktop ? false : "y"}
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
                  className="shrink-0 touch-none border-b border-white/10 px-4 py-1"
                  onPointerDown={(e) => {
                    if (!desktop) dragControls.start(e);
                  }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-base font-bold">{t("logBtn")}</p>
                    <button
                      onClick={close}
                      onPointerDown={(e) => e.stopPropagation()}
                      aria-label={t("close")}
                      className="-mr-2 flex h-10 w-10 items-center justify-center rounded-full text-white/65 active:text-white"
                    >
                      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden>
                        <path d="M6 6l12 12M18 6 6 18" />
                      </svg>
                    </button>
                  </div>
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3">
                <LogContent onDone={close} />
                </div>
                {/* Pinned footer, independent of the cards: the serving size for every drink. */}
                <div className="shrink-0 border-t border-white/10 bg-[#1c0f09] px-4 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                  <SizeSwitch />
                </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}
