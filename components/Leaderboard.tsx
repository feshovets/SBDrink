"use client";

import { Fragment, useMemo, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useBoard } from "@/lib/useBoard";
import { useRankMoves, type Move } from "@/lib/useRankMoves";
import { useKinds } from "@/lib/useKinds";
import { computeRows, computeTotals } from "@/lib/stats";
import { useT } from "@/lib/i18n";
import { fmtUnits, kindTint, unitWord, type KindDef } from "@/lib/kinds";
import { Avatar } from "./Avatar";
import { SiteHeader } from "./SiteHeader";
import { LogSheet } from "./LogSheet";
import { Lights } from "./Lights";
import { TopKinds } from "./TopKinds";
import { DrinkIcon } from "./DrinkIcon";
import { TelegramLogin } from "./TelegramLogin";

// The serving size of a feed entry (only worth showing when the drink has more than one).
const measureOf = (k: KindDef, ml?: number | null) =>
  k.measures.length > 1 ? k.measures.find((m) => m.ml === ml)?.label : undefined;


const TIERS = {
  base: { card: "", rank: "", avatar: undefined, name: "", score: "" },
  hero: { card: "lg:col-span-2 lg:min-h-[140px] lg:gap-6 lg:p-6", rank: "lg:text-4xl lg:w-12", avatar: 72, name: "lg:text-4xl min-[1920px]:text-5xl", score: "lg:text-7xl min-[1920px]:text-8xl" },
  medium: { card: "lg:min-h-[110px] lg:p-5", rank: "lg:text-3xl", avatar: 56, name: "lg:text-2xl min-[1920px]:text-3xl", score: "lg:text-5xl min-[1920px]:text-6xl" },
  mediumWide: { card: "lg:col-span-2 lg:min-h-[110px] lg:p-5", rank: "lg:text-3xl", avatar: 56, name: "lg:text-2xl min-[1920px]:text-3xl", score: "lg:text-5xl min-[1920px]:text-6xl" },
  row: { card: "lg:col-span-2 lg:min-h-16 lg:py-2.5", rank: "lg:text-2xl", avatar: 40, name: "lg:text-xl min-[1920px]:text-2xl", score: "lg:text-3xl min-[1920px]:text-4xl" },
} as const;

// >= 1024px: the desktop "live board" layout (hero for #1, medium cards for #2-3, compact rows below).
const LG = "(min-width: 1024px)";
function useLg() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(LG);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(LG).matches,
    () => false,
  );
}

export function Leaderboard() {
  const lg = useLg();
  const { kinds, byId } = useKinds();
  const { players, drinks, ready, now, auth } = useBoard(kinds);
  const t = useT();
  const totals = useMemo(() => computeTotals(drinks, byId), [drinks, byId]);
  const rows = useMemo(() => computeRows(players, drinks, now, byId), [players, drinks, now, byId]);
  // People who haven't drunk are grouped at the bottom ("Команда сочків") instead of taking up rows.
  const drinkers = useMemo(() => rows.filter((r) => r.units > 0), [rows]);
  const sober = useMemo(() => rows.filter((r) => r.units <= 0), [rows]);
  // Ties share a rank (1, 1, 3); rows are already sorted by units.
  const ranks = useMemo(() => drinkers.map((r) => drinkers.findIndex((x) => x.units === r.units) + 1), [drinkers]);
  // The five most-drunk kinds (only ones that were actually drunk).
  const topDrinks = useMemo(
    () =>
      kinds
        .map((k, i) => ({ k, i, n: totals.byKind[k.kind] ?? 0 }))
        .filter((x) => x.n > 0)
        .sort((a, b) => b.n - a.n || a.i - b.i)
        .slice(0, 5),
    [kinds, totals.byKind],
  );
  const playerMoves = useRankMoves(
    useMemo(() => Object.fromEntries(drinkers.map((r, i) => [r.player.id, ranks[i]])), [drinkers, ranks]),
  );
  const drinkMoves = useRankMoves(
    useMemo(() => Object.fromEntries(topDrinks.map((x, i) => [x.k.kind, i + 1])), [topDrinks]),
  );
  const names = useMemo(() => new Map(players.map((p) => [p.id, p.name])), [players]);

  function ago(iso: string) {
    if (!now) return "";
    const min = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60_000));
    if (min < 1) return t("justNow");
    if (min < 60) return t("minAgo", { n: min });
    if (min < 24 * 60) return t("hoursAgo", { n: Math.floor(min / 60) });
    return t("daysAgo", { n: Math.floor(min / (24 * 60)) });
  }

  // The board is for signed-in Telegram users only (the data route refuses everyone else).
  if (auth === "denied") return <TelegramLogin />;
  if (auth === "loading") return <main className="flex min-h-dvh items-center justify-center p-6 text-white/60">{t("loading")}</main>;

  return (
    <>
      <Lights />
      <main className="mx-auto flex min-h-dvh w-full max-w-[1200px] flex-col gap-6 px-4 pb-32 pt-4 md:gap-8 md:px-10 md:pt-6 lg:max-w-[1360px] lg:gap-8 lg:px-12 lg:pb-24 min-[1920px]:max-w-[1680px] min-[1920px]:px-16">
        <SiteHeader />

        <section className="flex items-center justify-between gap-6 border-y-2 border-white/10 py-4 md:py-5">
          <div className="flex min-w-0 divide-x divide-white/15">
            <Stat label={t("stat.drinks")} value={String(totals.drinks)} />
            <Stat label={t("stat.litres")} value={totals.litres.toFixed(1)} />
            <Stat label={t("stat.units")} value={fmtUnits(totals.units)} />
          </div>
          {/* The Log button lands here on desktop (see LogSheet). */}
          <div id="log-slot" className="hidden shrink-0 md:block" />
        </section>

        <div className="lg:hidden"><TopKinds kinds={kinds} counts={totals.byKind} /></div>

        <div className="grid flex-1 grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-x-12 min-[1920px]:grid-cols-[minmax(0,1fr)_440px] min-[1920px]:gap-x-16">
          <section className="min-w-0">
            <div className="mb-3 flex items-center gap-2.5">
              <h2 className="section-title lg:text-xl min-[1920px]:text-2xl">{t("board")}</h2>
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
            <ul className="flex flex-col gap-2.5 md:gap-3 lg:grid lg:grid-cols-2 lg:gap-4">
              {drinkers.map((r, i) => {
                const leader = ranks[i] === 1;
                const medal = ranks[i] <= 3;
                const badge = r.badge;
                // Desktop hierarchy: #1 is the hero, #2-3 sit side by side, everyone else is a compact row.
                const tier = !lg ? TIERS.base : i === 0 ? TIERS.hero : i < 3 ? (drinkers.length === 2 && i === 1 ? TIERS.mediumWide : TIERS.medium) : TIERS.row;
                return (
                  <Fragment key={r.player.id}>
                    {i === 3 && (
                      <li className="divider py-1 lg:col-span-2">
                        <span>{t("divider")}</span>
                      </li>
                    )}
                    <motion.li
                      layout
                      transition={{ type: "spring", stiffness: 350, damping: 35 }}
                      className={`row-card flex items-center gap-3 p-3 md:gap-4 md:p-4 ${tier.card} ${
                        leader ? "row-leader" : ""
                      }`}
                    >
                      <span
                        className={`rank-num relative w-7 shrink-0 text-center text-xl md:w-9 md:text-2xl ${tier.rank} ${
                          medal ? `rank-${ranks[i]}` : "text-white/50 lg:text-white/70"
                        }`}
                      >
                        {ranks[i]}
                        <MoveArrow move={playerMoves[r.player.id]} />
                      </span>
                      <Avatar name={r.player.name} url={r.player.avatar_url} size={tier.avatar ?? (i < 3 ? 48 : 40)} />
                      <div className="min-w-0 flex-1">
                        <p className={`truncate text-base font-semibold md:text-lg ${tier.name}`}>{r.player.name}</p>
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
                          className={`score origin-right text-2xl md:text-3xl ${tier.score} ${leader ? "score-gold" : ""}`}
                        >
                          {fmtUnits(r.units)}
                        </motion.p>
                        <p className="mt-1 text-[11px] font-medium text-white/55 lg:text-xs lg:text-white/70">{unitWord(r.units)}</p>
                      </div>
                    </motion.li>
                  </Fragment>
                );
              })}
            </ul>

            {sober.length > 0 && (
              <div className="mt-6 lg:mt-10">
                <div className="mb-3 flex items-center gap-2.5">
                  <h2 className="section-title lg:text-xl">{t("soberTeam")}</h2>
                  <span className="rounded-full bg-white/10 px-2 py-0.5 text-[13px] font-semibold text-white/75">
                    {sober.length}
                  </span>
                </div>
                <ul className="flex flex-wrap gap-1.5">
                  {sober.map((r) => (
                    <li key={r.player.id} className="chip flex max-w-full items-center gap-2 py-1 pl-1 pr-3 text-[13px] font-medium text-white/80 lg:text-sm">
                      <Avatar name={r.player.name} url={r.player.avatar_url} size={24} />
                      <span className="min-w-0 break-words">{r.player.name}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          <aside className="min-w-0">
            <h2 className="section-title mb-3 lg:text-xl min-[1920px]:text-2xl">{t("feed")}</h2>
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
                      className="panel flex items-center gap-2 px-3 py-2.5 text-sm font-medium lg:rounded-none! lg:border-0! lg:border-b! lg:border-white/10! lg:bg-none! lg:bg-transparent! lg:px-1 lg:py-3 lg:text-base lg:shadow-none! min-[1920px]:text-lg"
                    >
                      <span style={{ color: kindTint(k.color) }}><DrinkIcon name={k.icon} className="h-6 w-6" /></span>
                      <span className="min-w-0 flex-1 truncate">
                        <b className="font-semibold">{names.get(d.player_id) ?? "?"}</b>
                        <span className="text-white/65"> · {k.label}{measureOf(k, d.ml) ? ` · ${measureOf(k, d.ml)}` : ""}</span>
                      </span>
                      <span className="shrink-0 text-xs text-white/60 lg:text-sm lg:text-white/70">{ago(d.created_at)}</span>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>

            {/* Desktop only (phones keep the chips under the stats): the most-drunk drinks. */}
            {topDrinks.length > 0 && (
              <div className="mt-8 hidden lg:block">
                <h2 className="section-title mb-3 lg:text-xl min-[1920px]:text-2xl">{t("topDrinks")}</h2>
                <ol className="flex flex-col">
                  {topDrinks.map(({ k, n }, i) => (
                    <li key={k.kind} className="flex items-center gap-3 border-b border-white/10 py-2.5 text-base min-[1920px]:text-lg">
                      <span className="relative w-5 text-center text-sm font-bold text-white/60">{i + 1}<MoveArrow move={drinkMoves[k.kind]} /></span>
                      <span className="shrink-0" style={{ color: kindTint(k.color) }}>
                        <DrinkIcon name={k.icon} className="h-6 w-6" />
                      </span>
                      <span className="min-w-0 flex-1 truncate font-medium">{k.label}</span>
                      <b className="num text-xl tabular-nums">{n}</b>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </aside>
        </div>
      </main>
      <LogSheet />
    </>
  );
}

// A small triangle right in front of a rank number: moved up (green) or down (red) in the latest reshuffle.
function MoveArrow({ move }: { move?: Move }) {
  if (!move) return null;
  return (
    <span className="absolute right-1/2 top-1/2 mr-[0.6em] -translate-y-1/2 leading-none">
      <motion.span
        initial={{ opacity: 0, x: -3 }}
        animate={{ opacity: 1, x: 0 }}
        aria-label={move === "up" ? "піднявся" : "опустився"}
        className={`block text-[9px] lg:text-[11px] ${move === "up" ? "text-emerald-400" : "text-rose-400"}`}
      >
        {move === "up" ? "▲" : "▼"}
      </motion.span>
    </span>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 px-4 first:pl-0 min-[400px]:px-6 md:px-10">
      <p className="truncate text-[13px] font-medium text-white/60 md:text-sm md:text-white/70">{label}</p>
      <motion.p
        key={value}
        initial={{ scale: 1.1 }}
        animate={{ scale: 1 }}
        className="num mt-2 origin-left whitespace-nowrap text-2xl min-[400px]:text-3xl md:text-4xl lg:text-5xl min-[1920px]:text-6xl"
      >
        {value}
      </motion.p>
    </div>
  );
}
