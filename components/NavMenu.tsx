"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { getBrowserClient, hasSupabase } from "@/lib/supabase";
import { useT } from "@/lib/i18n";
import { MenuIcon } from "./MenuIcon";
import { PlayerView } from "./PlayerView";

export const TOKEN_KEY = "sbd.token";

const noop = () => () => {};
const useMounted = () => useSyncExternalStore(noop, () => true, () => false);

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

function NavItem({ href, label, active, onGo }: { href: string; label: string; active: boolean; onGo: () => void }) {
  return (
    <Link
      href={href}
      onClick={onGo}
      className={`flex min-h-12 items-center gap-3 rounded-xl px-3 text-base font-semibold ${
        active ? "bg-white/10" : "active:bg-white/5 md:hover:bg-white/5"
      }`}
    >
      <span className={`h-2 w-2 rounded-full ${active ? "bg-sb-orange" : "bg-white/20"}`} />
      {label}
    </Link>
  );
}

// What lives inside the popup/sheet: a static render of the profile page + links.
function CabinetContent({
  previewToken,
  meHref,
  admin,
  path,
  onGo,
}: {
  previewToken: string | null;
  meHref: string | null;
  admin: boolean;
  path: string;
  onGo: () => void;
}) {
  const t = useT();
  return (
    <div className="flex flex-col gap-3">
      {previewToken ? (
        <div className="relative max-h-[min(38vh,340px)] overflow-hidden rounded-2xl md:max-h-[min(44vh,360px)]">
          {/* Static snippet: the real PlayerView, rendered inert (no taps, no focus). */}
          <div inert aria-hidden>
            <PlayerView token={previewToken} preview />
          </div>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#1c0f09] via-[#1c0f09]/80 to-transparent" />
        </div>
      ) : (
        <p className="note px-1">{t("noPlayer")}</p>
      )}

      {meHref && (
        <Link href={meHref} onClick={onGo} className="btn-game btn-primary flex min-h-12 items-center justify-center p-3">
          {t("openCabinet")}
        </Link>
      )}

      <nav className="flex flex-col">
        <NavItem href="/" label={t("navBoard")} active={path === "/"} onGo={onGo} />
        {admin && (
          <>
            <p className="note mt-2 mb-1 px-3">{t("adminOnly")}</p>
            <NavItem href="/admin" label={t("navAdmin")} active={path === "/admin"} onGo={onGo} />
          </>
        )}
      </nav>
    </div>
  );
}

export function NavMenu() {
  const t = useT();
  const path = usePathname();
  const mounted = useMounted();
  const desktop = useDesktop();
  const [open, setOpen] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [admin, setAdmin] = useState(!hasSupabase); // mock mode: the demo user is an admin

  const close = () => setOpen(false);

  function toggle() {
    if (open) return close();
    setOpen(true);
    if (!hasSupabase) return;
    try {
      setToken(localStorage.getItem(TOKEN_KEY));
    } catch {}
    getBrowserClient()
      .auth.getSession()
      .then(({ data }) => setAdmin(Boolean(data.session)));
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  const previewToken = hasSupabase ? token : "demo";
  const meHref = previewToken ? `/p/${previewToken}` : null;
  const content = (
    <CabinetContent previewToken={previewToken} meHref={meHref} admin={admin} path={path} onGo={close} />
  );

  return (
    <>
      <button
        aria-label={t("menu")}
        aria-expanded={open}
        onClick={toggle}
        className="flex h-11 w-12 items-center justify-center"
      >
        <MenuIcon open={open} className="h-5 w-7" />
      </button>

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
            {open && desktop && (
              <motion.div
                key="popup-wrap"
                className="pointer-events-none fixed inset-0 z-[101] flex items-center justify-center p-6"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <motion.div
                  role="dialog"
                  aria-modal="true"
                  className="pointer-events-auto relative w-full max-w-md rounded-3xl border-2 border-white/15 bg-[#1c0f09] p-5 shadow-[0_24px_60px_rgba(0,0,0,0.6)]"
                  initial={{ opacity: 0, scale: 0.94, y: 16 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 8 }}
                  transition={{ type: "spring", damping: 30, stiffness: 360 }}
                >
                  <button
                    aria-label={t("close")}
                    onClick={close}
                    className="absolute -right-3 -top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full border-2 border-white/20 bg-[#1c0f09] text-white/80"
                  >
                    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                      <path d="M6 6l12 12M18 6 6 18" />
                    </svg>
                  </button>
                  {content}
                </motion.div>
              </motion.div>
            )}
            {open && !desktop && (
              <motion.div
                key="sheet"
                role="dialog"
                aria-modal="true"
                className="fixed inset-x-0 bottom-0 z-[101] mx-auto max-w-md rounded-t-3xl border-2 border-b-0 border-white/15 bg-[#1c0f09] px-4 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-[0_-12px_40px_rgba(0,0,0,0.55)] max-h-[92vh] overflow-y-auto"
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
                <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-white/25" />
                {content}
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}
