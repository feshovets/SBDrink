"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion, useAnimationControls } from "framer-motion";
import { hasSupabase } from "@/lib/supabase";
import { triggerGlow, useGlow } from "@/lib/lightsGlow";
import { useT } from "@/lib/i18n";
import { Brand } from "./Brand";

export function SiteHeader() {
  const t = useT();
  const path = usePathname();
  const router = useRouter();
  // Hidden admin entry: hold the logo and a bookmark slides in from the right; tap it to open admin.
  const hold = useRef<ReturnType<typeof setTimeout> | null>(null);
  const held = useRef(false);
  const [tab, setTab] = useState(false);
  useEffect(() => {
    if (!tab) return;
    const id = setTimeout(() => setTab(false), 4000);
    return () => clearTimeout(id);
  }, [tab]);
  const startHold = () => {
    held.current = false;
    hold.current = setTimeout(() => {
      held.current = true;
      setTab(true); // a bookmark slides in from the right edge; you have to catch it
    }, 2000);
  };
  const endHold = () => {
    if (hold.current) clearTimeout(hold.current);
    hold.current = null;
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
            onClick={() => {
              setTab(false);
              router.push("/admin");
            }}
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 26, stiffness: 320 }}
            className="fixed right-0 top-12 z-50 flex min-h-12 items-center gap-2 rounded-l-xl border-2 border-r-0 border-white/20 bg-[#f4ece6] py-2 pl-4 pr-3 text-sm font-bold text-[#180c07] shadow-[0_8px_24px_rgba(0,0,0,0.5)]"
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
