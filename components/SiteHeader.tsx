"use client";

import Link from "next/link";
import { hasSupabase } from "@/lib/supabase";
import { useT } from "@/lib/i18n";
import { Brand } from "./Brand";

export function SiteHeader() {
  const t = useT();
  return (
    <div className="relative z-30 flex items-center gap-3">
      <Link href="/" aria-label="Scoutbytes" className="flex min-h-11 items-center">
        <Brand />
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
