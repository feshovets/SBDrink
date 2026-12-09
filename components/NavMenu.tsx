"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { hasSupabase } from "@/lib/supabase";
import { useT } from "@/lib/i18n";

export const TOKEN_KEY = "sbd.token";

export function NavMenu() {
  const t = useT();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const meHref = hasSupabase ? (token ? `/p/${token}` : null) : "/p/demo";
  const items = [
    { href: "/", label: t("navBoard") },
    ...(meHref ? [{ href: meHref, label: t("navMe") }] : []),
    { href: "/admin", label: t("navAdmin") },
  ];

  return (
    <div className="relative">
      <button
        aria-label={t("menu")}
        aria-expanded={open}
        onClick={() => {
          if (!open) {
            try {
              setToken(localStorage.getItem(TOKEN_KEY));
            } catch {}
          }
          setOpen(!open);
        }}
        className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-white/20 bg-black/25"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          {open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <nav className="panel absolute right-0 top-13 z-50 w-60 p-2">
            {items.map((it) => (
              <Link
                key={it.href}
                href={it.href}
                onClick={() => setOpen(false)}
                className={`flex min-h-12 items-center gap-3 rounded-xl px-3 text-base font-semibold ${
                  path === it.href ? "bg-white/10" : "hover:bg-white/5"
                }`}
              >
                <span className={`h-2 w-2 rounded-full ${path === it.href ? "bg-sb-orange" : "bg-white/20"}`} />
                {it.label}
              </Link>
            ))}
            <a
              href="https://scoutbytes.com"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className="flex min-h-12 items-center gap-3 rounded-xl px-3 text-base font-semibold text-white/70 hover:bg-white/5"
            >
              <span className="h-2 w-2 rounded-full bg-white/20" />
              {t("navSite")} ↗
            </a>
          </nav>
        </>
      )}
    </div>
  );
}
