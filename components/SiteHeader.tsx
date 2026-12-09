"use client";

import Link from "next/link";
import { hasSupabase } from "@/lib/supabase";
import { useT } from "@/lib/i18n";
import { Brand } from "./Brand";
import { NavMenu } from "./NavMenu";

export function SiteHeader() {
  const t = useT();
  const demo = !hasSupabase;
  return (
    <div className="relative z-30 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <Link href="/" aria-label="Scoutbytes" className="flex min-h-11 items-center">
          <Brand />
        </Link>
        <span className="live-tag">
          <i className={`dot ${demo ? "dot-demo" : ""}`} />
          {demo ? t("demoTag") : t("live")}
        </span>
      </div>
      <NavMenu />
    </div>
  );
}
