"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAnimationControls } from "framer-motion";
import { hasSupabase } from "@/lib/supabase";
import { triggerGlow, useGlow } from "@/lib/lightsGlow";
import { useT } from "@/lib/i18n";
import { Brand } from "./Brand";

export function SiteHeader() {
  const t = useT();
  const path = usePathname();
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
        className="flex min-h-11 items-center"
        onClick={(e) => {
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
    </div>
  );
}
