"use client";

import { Fragment, useEffect, useMemo, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { fireConfetti } from "@/lib/confetti";
import { useBoard } from "@/lib/useBoard";
import { useKinds } from "@/lib/useKinds";
import { computeRows, computeTotals } from "@/lib/stats";
import { useT } from "@/lib/i18n";
import { kindTint } from "@/lib/kinds";
import { Avatar } from "./Avatar";
import { Hero } from "./Hero";
import { SiteHeader } from "./SiteHeader";
import { TopKinds } from "./TopKinds";
import { DrinkIcon } from "./DrinkIcon";

const MILESTONE = 25; // a little confetti burst every 25 drinks
const XMAS = ["#e32b2b", "#1f8a5b", "#ffd34d", "#ffffff", "#e45a1f"];

export function Leaderboard() {
  const { kinds, byId } = useKinds();
  const { players, drinks, ready, now } = useBoard(kinds);
  const t = useT();
  const totals = useMemo(() => computeTotals(drinks, byId), [drinks, byId]);
  const rows = useMemo(() => computeRows(players, drinks, now, byId), [players, drinks, now, byId]);
  // Ties share a rank (1, 1, 3); rows are already sorted by points.
  const ranks = useMemo(() => rows.map((r) => rows.findIndex((x) => x.points === r.points) + 1), [rows]);
  const names = useMemo(() => new Map(players.map((p) => [p.id, p.name])), [players]);

  const lastMilestone = useRef<number | null>(null);
  const leader = useRef<string | null>(null);

  useEffect(() => {
    const m = Math.floor(totals.drinks / MILESTONE);
    if (lastMilestone.current !== null && m > lastMilestone.current) {
      fireConfetti({ particleCount: 160, spread: 90, origin: { y: 0.3 }, colors: XMAS });
    }
    lastMilestone.current = m;
  }, [totals.drinks]);

  useEffect(() => {
    const top = rows[0]?.points ? rows[0].player.id : null;
    if (leader.current && top && top !== leader.current) {
      fireConfetti({ particleCount: 80, spread: 60, origin: { y: 0.5 }, colors: XMAS });
    }
    if (top) leader.current = top;
  }, [rows]);

  function ago(iso: string) {
    if (!now) return "";
    const s = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 1000));
    return s < 60 ? t("justNow") : t("minAgo", { n: Math.floor(s / 60) });
  }

  return (
    <>
      <div className="lights-strip" />
      <main className="mx-auto flex min-h-screen w-full max-w-[1200px] flex-col gap-6 px-4 pb-[max(2.5rem,env(safe-area-inset-bottom))] pt-4 md:gap-8 md:px-10 md:pt-6">
        <SiteHeader />

        <Hero />

        <section className="panel grid grid-cols-3 divide-x divide-white/10 py-4 md:py-6">
          <Stat label={t("stat.drinks")} value={String(totals.drinks)} accent />
          <Stat label={t("stat.litres")} value={totals.litres.toFixed(1)} />
          <Stat label={t("stat.pure")} value={Math.round(totals.pureMl).toString()} />
        </section>

        <TopKinds kinds={kinds} counts={totals.byKind} />

        <div className="grid flex-1 grid-cols-1 gap-8 lg:grid-cols-[1fr_320px] lg:gap-10">
          <section className="min-w-0">
            <h2 className="section-title mb-3">{t("board")}</h2>
            {!ready && <p className="text-white/60">{t("syncing")}</p>}
            {ready && rows.length === 0 && <p className="text-white/60">{t("empty")}</p>}
            <ul className="flex flex-col gap-2.5 md:gap-3">
              {rows.map((r, i) => (
                <Fragment key={r.player.id}>
                  {i === 3 && (
                    <li className="divider py-1">
                      <span>{t("divider")}</span>
                    </li>
                  )}
                  <motion.li
                    layout
                    transition={{ type: "spring", stiffness: 350, damping: 35 }}
                    className={`row-card flex items-center gap-3 p-3 md:gap-5 md:p-4 ${
                      ranks[i] === 1 && r.points > 0 ? "panel-gold !bg-[#2e1608]" : ""
                    }`}
                  >
                    <span
                      className={`rank-num w-8 shrink-0 text-center md:w-14 ${
                        r.points > 0 && ranks[i] <= 3 ? `rank-${ranks[i]} text-4xl md:text-6xl` : "text-2xl text-white/60 md:text-4xl"
                      }`}
                    >
                      {r.points > 0 ? ranks[i] : "–"}
                    </span>
                    <Avatar name={r.player.name} url={r.player.avatar_url} size={i < 3 ? 52 : 42} />
                    <div className="min-w-0 flex-1">
                      <p className={`truncate font-bold ${i < 3 ? "text-xl md:text-2xl" : "text-base md:text-xl"}`}>
                        {r.player.name}
                      </p>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {r.badges.map((b) => (
                          <span key={b} className="badge">
                            {t(`badge.${b}`)}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <motion.p
                        key={r.points}
                        initial={{ scale: 1.25 }}
                        animate={{ scale: 1 }}
                        className={`score ${i < 3 ? "text-4xl md:text-5xl" : "text-3xl md:text-4xl"}`}
                      >
                        {r.points}
                      </motion.p>
                      <p className="text-[11px] font-medium text-white/55">{t("drinksN", { n: r.alcohol })}</p>
                    </div>
                  </motion.li>
                </Fragment>
              ))}
            </ul>
          </section>

          <aside className="min-w-0">
            <h2 className="section-title mb-3">{t("feed")}</h2>
            <ul className="flex flex-col gap-2">
              <AnimatePresence initial={false}>
                {drinks.slice(0, 6).map((d) => {
                  const k = byId[d.kind];
                  if (!k) return null;
                  return (
                    <motion.li
                      key={d.id}
                      initial={{ opacity: 0, y: -12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      layout
                      className="panel flex items-center gap-2 px-3 py-2.5 text-sm font-medium"
                    >
                      <span style={{ color: kindTint(k.color) }}><DrinkIcon name={k.icon} className="h-6 w-6" /></span>
                      <span className="min-w-0 flex-1 truncate">
                        <b className="font-semibold">{names.get(d.player_id) ?? "?"}</b> · {k.label}
                      </span>
                      <span className="shrink-0 text-xs text-white/60">{ago(d.created_at)}</span>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
          </aside>
        </div>
      </main>
    </>
  );
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="min-w-0 px-3 md:px-6">
      <p className="truncate text-xs font-semibold text-white/60 md:text-sm">{label}</p>
      <motion.p
        key={value}
        initial={{ scale: 1.12 }}
        animate={{ scale: 1 }}
        className={`mt-2 origin-left text-2xl leading-none min-[400px]:text-3xl sm:text-4xl md:text-5xl ${accent ? "score" : "num text-white"}`}
      >
        {value}
      </motion.p>
    </div>
  );
}
