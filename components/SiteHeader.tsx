"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion, useAnimationControls } from "framer-motion";
import { hasSupabase } from "@/lib/supabase";
import { useTelegram } from "@/lib/telegram/client";
import { triggerGlow, useGlow } from "@/lib/lightsGlow";
import { useT } from "@/lib/i18n";
import { Brand } from "./Brand";

// Client-side gap between receiving the start key and sending the claim (server minimum: HOLD_MIN_MS = 1.5 s).
const CLAIM_GAP_MS = 1600;

export function SiteHeader() {
  const t = useT();
  const path = usePathname();
  const router = useRouter();
  // Hidden admin entry: hold the logo ~2 s. The server times the hold itself (start -> claim) and only then
  // hands out a one-time key; a bookmark slides in from the right and tapping it redeems the key.
  const tg = useTelegram();
  const hold = useRef<ReturnType<typeof setTimeout>[]>([]);
  const held = useRef(false);
  const startKey = useRef<string | null>(null);
  const ticket = useRef<string | null>(null);
  const [tab, setTab] = useState(false);
  useEffect(() => {
    if (!tab) return;
    const id = setTimeout(() => setTab(false), 4000);
    return () => clearTimeout(id);
  }, [tab]);
  const identity = () => {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (tg.initData) headers.Authorization = `tma ${tg.initData}`;
    return headers;
  };
  const call = async (body: Record<string, unknown>) => {
    const r = await fetch("/api/admin-key", { method: "POST", headers: identity(), body: JSON.stringify(body) });
    return r.ok ? ((await r.json()) as { start?: string; key?: string }) : null;
  };
  // Timeline of one hold: press -> (350 ms) ask for "start" -> (2 s) the hold counts -> claim. The claim waits for
  // the start key however slow the network is, and goes at least CLAIM_GAP_MS after the key arrived, so the
  // server (which wants >= 1.5 s between the two) never rejects it. Letting go before 2 s cancels; after, it doesn't.
  const pending = useRef<{ startAt: number | null; held: boolean; claimed: boolean } | null>(null);
  const tryClaim = (p: NonNullable<typeof pending.current>) => {
    if (pending.current !== p || !p.held || p.startAt === null || p.claimed) return;
    p.claimed = true;
    const wait = Math.max(0, p.startAt + CLAIM_GAP_MS - Date.now());
    hold.current.push(
      setTimeout(async () => {
        if (pending.current !== p || !startKey.current) return;
        const key = (await call({ phase: "claim", start: startKey.current }))?.key;
        if (key) {
          ticket.current = key;
          setTab(true);
          try {
            window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred?.("success");
          } catch {}
        }
      }, wait),
    );
  };
  const startHold = (e: React.PointerEvent<HTMLElement>) => {
    if (e.button !== 0) return;
    // Keep getting this pointer's events even if it drifts off the logo, so a small wobble doesn't cancel.
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    held.current = false;
    startKey.current = null;
    const p = { startAt: null as number | null, held: false, claimed: false };
    pending.current = p;
    // A quick tap (the tree gag) never reaches the server; the clock starts after a short press.
    hold.current = [
      setTimeout(async () => {
        const start = (await call({ phase: "start" }))?.start ?? null;
        if (pending.current !== p || !start) return;
        startKey.current = start;
        p.startAt = Date.now();
        tryClaim(p);
      }, 350),
      setTimeout(() => {
        held.current = true;
        p.held = true;
        tryClaim(p);
      }, 2000),
    ];
  };
  const endHold = () => {
    // Released after the hold counted: let the claim finish. Released early: cancel everything.
    if (pending.current?.held) return;
    pending.current = null;
    hold.current.forEach(clearTimeout);
    hold.current = [];
  };
  const tree = useAnimationControls();
  const glow = useGlow();

  // Easter egg: tap the logo and the tree shakes while the garland and the ornaments glow at random.
  function playGag() {
    tree.start({
      rotate: [0, -14, 12, -10, 8, -5, 3, 0],
      transition: { duration: 0.8, ease: "easeInOut" },
    });
    triggerGlow();
  }

  return (
    <div className="relative z-30 flex items-center gap-3">
      {/* Deliberately not an <a>: Android's WebView turns a long press on a link into its own "copy link"
          menu and desktop webviews into a link drag, and either one kills the hidden admin hold. */}
      <div
        role="link"
        tabIndex={0}
        aria-label="Scoutbytes"
        className="flex min-h-11 cursor-pointer touch-none select-none items-center [-webkit-touch-callout:none] [-webkit-user-drag:none]"
        draggable={false}
        onDragStart={(e) => e.preventDefault()}
        onPointerDown={startHold}
        onPointerUp={endHold}
        onPointerCancel={endHold}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if (e.key === "Enter") router.push("/");
        }}
        onClick={() => {
          if (held.current) {
            held.current = false;
            return;
          }
          // On the home page the logo has nowhere to go, so it plays the gag instead.
          if (path === "/") playGag();
          else router.push("/");
        }}
      >
        <Brand
          treeControls={tree}
          glow={glow}
          onTreeClick={(e) => {
            // The tree itself always plays it, on any page.
            e.preventDefault();
            e.stopPropagation();
            playGag();
          }}
        />
      </div>
      {hasSupabase && (
        <span className="live-tag ml-auto leading-none">
          <i className="dot" />
          {t("live")}
        </span>
      )}
      <AnimatePresence>
        {tab && (
          <motion.button
            key="admin-tab"
            onClick={async () => {
              setTab(false);
              try {
                const key = ticket.current;
                ticket.current = null;
                // Plain navigation: the server swaps the one-time key for a cookie and redirects to /admin.
                if (key) window.location.assign(new URL(`/api/admin-enter?k=${encodeURIComponent(key)}`, window.location.origin).href);
              } catch {}
            }}
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 26, stiffness: 320 }}
            className="fixed right-0 top-[calc(3rem+env(safe-area-inset-top))] z-50 flex min-h-12 items-center gap-2 rounded-l-xl border-2 border-r-0 border-white/20 bg-[#f4ece6] py-2 pl-4 pr-3 text-sm font-bold text-[#180c07] shadow-[0_8px_24px_rgba(0,0,0,0.5)]"
          >
            {t("navAdmin")}
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M9 5l7 7-7 7" />
            </svg>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
