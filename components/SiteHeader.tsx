"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useAnimationControls } from "framer-motion";
import { hasSupabase } from "@/lib/supabase";
import { TOKEN_KEY } from "@/lib/token";
import { useTelegram } from "@/lib/telegram/client";
import { triggerGlow, useGlow } from "@/lib/lightsGlow";
import { useT } from "@/lib/i18n";
import { Brand } from "./Brand";

export function SiteHeader() {
  const t = useT();
  const path = usePathname();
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
    let token: string | null = null;
    try {
      token = localStorage.getItem(TOKEN_KEY);
    } catch {}
    if (tg.initData) headers.Authorization = `tma ${tg.initData}`;
    return { headers, token };
  };
  const call = async (body: Record<string, unknown>) => {
    const { headers, token } = identity();
    const r = await fetch("/api/admin-key", { method: "POST", headers, body: JSON.stringify({ ...body, token }) });
    return r.ok ? ((await r.json()) as { start?: string; key?: string }) : null;
  };
  const startHold = () => {
    held.current = false;
    startKey.current = null;
    // A quick tap (the tree gag) never reaches the server; the clock starts after a short press.
    hold.current = [
      setTimeout(async () => {
        startKey.current = (await call({ phase: "start" }))?.start ?? null;
      }, 350),
      setTimeout(async () => {
        held.current = true;
        if (!startKey.current) return;
        const key = (await call({ phase: "claim", start: startKey.current }))?.key;
        if (key) {
          ticket.current = key;
          setTab(true);
        }
      }, 2000),
    ];
  };
  const endHold = () => {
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
      <Link
        href="/"
        aria-label="Scoutbytes"
        className="flex min-h-11 select-none items-center [-webkit-touch-callout:none]"
        onPointerDown={startHold}
        onPointerUp={endHold}
        onPointerLeave={endHold}
        onPointerCancel={endHold}
        onContextMenu={(e) => e.preventDefault()}
        onClick={(e) => {
          if (held.current) {
            e.preventDefault();
            held.current = false;
            return;
          }
          // On the home page the logo has nowhere to go, so it plays the gag instead.
          if (path === "/") {
            e.preventDefault();
            playGag();
          }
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
      </Link>
      {hasSupabase && (
        <span className="live-tag">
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
