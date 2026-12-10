"use client";

import { Fragment, useEffect, useMemo, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { fireConfetti } from "@/lib/confetti";
import { useBoard } from "@/lib/useBoard";
import { useKinds } from "@/lib/useKinds";
import { computeRows, computeTotals } from "@/lib/stats";
import { useT } from "@/lib/i18n";
import { fmtUnits, kindTint, unitWord, type KindDef } from "@/lib/kinds";
import { Avatar } from "./Avatar";
import { SiteHeader } from "./SiteHeader";
import { LogSheet } from "./LogSheet";
import { TopKinds } from "./TopKinds";
import { DrinkIcon } from "./DrinkIcon";

// The serving size of a feed entry (only worth showing when the drink has more than one).
const measureOf = (k: KindDef, ml?: number | null) =>
  k.measures.length > 1 ? k.measures.find((m) => m.ml === ml)?.label : undefined;

const MILESTONE = 25; // a little confetti burst every 25 drinks
const XMAS = ["#e32b2b", "#1f8a5b", "#ffd34d", "#ffffff", "#e45a1f"];

export function Leaderboard() {
  const { kinds, byId } = useKinds();
  const { players, drinks, ready, now } = useBoard(kinds);
  const t = useT();
  const totals = useMemo(() => computeTotals(drinks, byId), [drinks, byId]);
  const rows = useMemo(() => computeRows(players, drinks, now, byId), [players, drinks, now, byId]);
  // People who haven't drunk are grouped at the bottom ("Команда сочків") instead of taking up rows.
  const drinkers = useMemo(() => rows.filter((r) => r.units > 0), [rows]);
  const sober = useMemo(() => rows.filter((r) => r.units <= 0), [rows]);
  // Ties share a rank (1, 1, 3); rows are already sorted by units.
  const ranks = useMemo(() => drinkers.map((r) => drinkers.findIndex((x) => x.units === r.units) + 1), [drinkers]);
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
    const top = drinkers[0]?.player.id ?? null;
    if (leader.current && top && top !== leader.current) {
      fireConfetti({ particleCount: 80, spread: 60, origin: { y: 0.5 }, colors: XMAS });
    }
    if (top) leader.current = top;
  }, [drinkers]);

  function ago(iso: string) {
    if (!now) return "";
    const min = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60_000));
    if (min < 1) return t("justNow");
    if (min < 60) return t("minAgo", { n: min });
    if (min < 24 * 60) return t("hoursAgo", { n: Math.floor(min / 60) });
    return t("daysAgo", { n: Math.floor(min / (24 * 60)) });
  }

  return (
    <>
      <div className="lights-strip" />
      <main className="mx-auto flex min-h-screen w-full max-w-[1200px] flex-col gap-6 px-4 pb-32 pt-4 md:gap-8 md:px-10 md:pb-10 md:pt-6">
        <SiteHeader />

        <section className="panel grid grid-cols-3 divide-x divide-white/10 py-4 md:py-6">
          <Stat label={t("stat.drinks")} value={String(totals.drinks)} />
          <Stat label={t("stat.litres")} value={totals.litres.toFixed(1)} />
          <Stat label={t("stat.units")} value={fmtUnits(totals.units)} />
        </section>

        <TopKinds kinds={kinds} counts={totals.byKind} />

        <div className="grid flex-1 grid-cols-1 gap-8 lg:grid-cols-[1fr_320px] lg:gap-10">
          <section className="min-w-0">
            <div className="mb-3 flex items-center gap-2.5">
              <h2 className="section-title">{t("board")}</h2>
              <span
                aria-label={`${t("stat.people")}: ${drinkers.length} / ${players.length}`}
                className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[13px] font-semibold text-white/75"
              >
                <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
                  <circle cx="12" cy="8" r="4" />
                  <path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" />
                </svg>
                {drinkers.length}/{players.length}
              </span>
            </div>
            {!ready && <p className="text-white/60">{t("syncing")}</p>}
            {ready && players.length === 0 && <p className="text-white/60">{t("empty")}</p>}
            {ready && players.length > 0 && drinkers.length === 0 && (
              <p className="rounded-[10px] bg-white/5 px-4 py-3 text-white/70">{t("noDrinkersYet")}</p>
            )}
            <ul className="flex flex-col gap-2.5 md:gap-3">
              {drinkers.map((r, i) => {
                const leader = ranks[i] === 1;
                const medal = ranks[i] <= 3;
                const badge = r.badge;
                return (
                  <Fragment key={r.player.id}>
                    {i === 3 && (
                      <li className="divider py-1">
                        <span>{t("divider")}</span>
                      </li>
                    )}
                    <motion.li
                      layout
                      transition={{ type: "spring", stiffness: 350, damping: 35 }}
                      className={`row-card flex items-center gap-3 p-3 md:gap-4 md:p-4 ${
                        leader ? "row-leader" : ""
                      }`}
                    >
                      <span
                        className={`rank-num w-7 shrink-0 text-center text-xl md:w-9 md:text-2xl ${
                          medal ? `rank-${ranks[i]}` : "text-white/50"
                        }`}
                      >
                        {ranks[i]}
                      </span>
                      <Avatar name={r.player.name} url={r.player.avatar_url} size={i < 3 ? 48 : 40} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-base font-semibold md:text-lg">{r.player.name}</p>
                        {badge && (
                          <div className="mt-1.5">
                            <span className={`badge ${leader ? "badge-gold" : ""}`}>{badge}</span>
                          </div>
                        )}
                      </div>
                      <div className="shrink-0 text-right">
                        <motion.p
                          key={r.units}
                          initial={{ scale: 1.2 }}
                          animate={{ scale: 1 }}
                          className={`score origin-right text-2xl md:text-3xl ${leader ? "score-gold" : ""}`}
                        >
                          {fmtUnits(r.units)}
                        </motion.p>
                        <p className="mt-1 text-[11px] font-medium text-white/55">{unitWord(r.units)}</p>
                      </div>
                    </motion.li>
                  </Fragment>
                );
              })}
            </ul>

            {sober.length > 0 && (
              <div className="mt-6">
                <div className="mb-3 flex items-center gap-2.5">
                  <h2 className="section-title">{t("soberTeam")}</h2>
                  <span className="rounded-full bg-white/10 px-2 py-0.5 text-[13px] font-semibold text-white/75">
                    {sober.length}
                  </span>
                </div>
                <ul className="flex flex-wrap gap-1.5">
                  {sober.map((r) => (
                    <li key={r.player.id} className="chip flex items-center gap-2 py-1 pl-1 pr-3 text-[13px] font-medium text-white/80">
                      <Avatar name={r.player.name} url={r.player.avatar_url} size={24} />
                      {r.player.name}
                    </li>
                  ))}
                </ul>
              </div>
            )}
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
                        <b className="font-semibold">{names.get(d.player_id) ?? "?"}</b>
                        <span className="text-white/65"> · {k.label}{measureOf(k, d.ml) ? ` · ${measureOf(k, d.ml)}` : ""}</span>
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
      <LogSheet />
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 px-3 md:px-6">
      <p className="truncate text-[13px] font-medium text-white/60">{label}</p>
      <motion.p
        key={value}
        initial={{ scale: 1.1 }}
        animate={{ scale: 1 }}
        className="num mt-2 origin-left whitespace-nowrap text-2xl min-[400px]:text-3xl md:text-4xl"
      >
        {value}
      </motion.p>
    </div>
  );
}
