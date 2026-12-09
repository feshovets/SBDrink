"use client";

import { Fragment, useEffect, useMemo, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import confetti from "canvas-confetti";
import { useBoard } from "@/lib/useBoard";
import { computeRows, computeTotals } from "@/lib/stats";
import { KIND_LIST } from "@/lib/kinds";
import { useT } from "@/lib/i18n";
import { Avatar } from "./Avatar";
import { Hero } from "./Hero";

const MILESTONE = 25;
const XMAS = ["#e32b2b", "#1f8a5b", "#ffd34d", "#ffffff", "#e45a1f"];

export function Leaderboard() {
  const { players, drinks, ready, now, demo } = useBoard();
  const t = useT();
  const totals = useMemo(() => computeTotals(drinks), [drinks]);
  const rows = useMemo(() => computeRows(players, drinks, now), [players, drinks, now]);
  const names = useMemo(() => new Map(players.map((p) => [p.id, p.name])), [players]);

  const lastMilestone = useRef<number | null>(null);
  const leader = useRef<string | null>(null);

  useEffect(() => {
    const m = Math.floor(totals.drinks / MILESTONE);
    if (lastMilestone.current !== null && m > lastMilestone.current) {
      confetti({ particleCount: 160, spread: 90, origin: { y: 0.3 }, colors: XMAS });
    }
    lastMilestone.current = m;
  }, [totals.drinks]);

  useEffect(() => {
    const top = rows[0]?.points ? rows[0].player.id : null;
    if (leader.current && top && top !== leader.current) {
      confetti({ particleCount: 80, spread: 60, origin: { y: 0.5 }, colors: XMAS });
    }
    if (top) leader.current = top;
  }, [rows]);

  const level = Math.floor(totals.drinks / MILESTONE) + 1;
  const intoLevel = totals.drinks % MILESTONE;

  function ago(iso: string) {
    if (!now) return "";
    const s = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 1000));
    return s < 60 ? t("justNow") : t("minAgo", { n: Math.floor(s / 60) });
  }

  return (
    <>
      <div className="lights-strip" />
      <main className="mx-auto flex min-h-screen w-full max-w-[1400px] flex-col gap-6 p-4 md:gap-10 md:p-12">
        <div className="flex items-start justify-between gap-4 pt-4 md:pt-8">
          <Hero />
          <p className="section-label shrink-0">{t("live")}</p>
        </div>
        {demo && <p className="section-label">{t("demo")}</p>}

        <div className="flex items-stretch gap-3">
          <div className="banner flex flex-1 items-center gap-3 px-4 py-3 text-white md:px-6 md:py-4">
            <div className="min-w-0 flex-1">
              <p className="title-game truncate text-xl md:text-3xl [-webkit-text-stroke:2px_var(--sb-black)]">
                {t("banner")}
              </p>
              <div className="mt-2 h-3 overflow-hidden rounded-full border-2 border-black/40 bg-black/35">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-[#ffd34d] to-white"
                  animate={{ width: `${(intoLevel / MILESTONE) * 100}%` }}
                  transition={{ type: "spring", stiffness: 80, damping: 20 }}
                />
              </div>
              <p className="mt-1 text-[11px] font-semibold opacity-90">
                {t("toLevel", { n: level + 1, m: MILESTONE - intoLevel })}
              </p>
            </div>
          </div>
          <div className="banner flex w-24 flex-col items-center justify-center px-2 py-2 text-white md:w-32">
            <span className="text-[11px] font-extrabold uppercase italic">{t("level")}</span>
            <motion.span
              key={level}
              initial={{ scale: 1.6 }}
              animate={{ scale: 1 }}
              className="title-game text-5xl md:text-6xl [-webkit-text-stroke:2px_var(--sb-black)]"
            >
              {level}
            </motion.span>
          </div>
        </div>

        <section className="grid grid-cols-2 gap-3 md:grid-cols-3">
          <Stat label={t("stat.drinks")} value={String(totals.drinks)} accent />
          <Stat label={t("stat.litres")} value={totals.litres.toFixed(1)} />
          <Stat label={t("stat.pure")} value={Math.round(totals.pureMl).toString()} className="col-span-2 md:col-span-1" />
        </section>

        <section className="flex flex-wrap gap-2">
          {KIND_LIST.map((k) => (
            <span key={k} className="chip px-3 py-1.5 text-sm">
              <span className="text-xs font-extrabold uppercase italic text-gold">{t(`kind.${k}`)}</span>{" "}
              <b className="ml-1 text-base">{totals.byKind[k]}</b>
            </span>
          ))}
        </section>

        <div className="grid flex-1 gap-8 lg:grid-cols-[1fr_340px] lg:gap-10">
          <section>
            <p className="section-label mb-3">{t("board")}</p>
            {!ready && <p className="text-white/60">{t("syncing")}</p>}
            {ready && rows.length === 0 && <p className="text-white/60">{t("empty")}</p>}
            <ul className="flex flex-col gap-3">
              {rows.map((r, i) => (
                <Fragment key={r.player.id}>
                  {i === 3 && (
                    <li className="divider py-2">
                      <span>▲ {t("divider")} ▲</span>
                    </li>
                  )}
                  <motion.li
                    layout
                    transition={{ type: "spring", stiffness: 350, damping: 35 }}
                    className={`row-card flex items-center gap-3 p-3 md:gap-5 md:p-4 ${
                      i === 0 && r.points > 0 ? "panel-gold !bg-[#2e1608]" : ""
                    }`}
                  >
                    <span
                      className={`rank-num w-12 text-center md:w-16 ${
                        i < 3 ? `rank-${i + 1} text-6xl md:text-7xl` : "text-4xl text-white md:text-5xl"
                      }`}
                    >
                      {i + 1}
                    </span>
                    <Avatar name={r.player.name} url={r.player.avatar_url} size={i < 3 ? 64 : 48} />
                    <div className="min-w-0 flex-1">
                      <p className={`truncate font-extrabold ${i < 3 ? "text-xl md:text-3xl" : "text-lg md:text-xl"}`}>
                        {r.player.name}
                      </p>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {r.badges.map((b) => (
                          <span
                            key={b}
                            className="rounded-full bg-sb-orange px-2 py-0.5 text-[10px] font-extrabold uppercase italic text-white shadow-[0_2px_0_rgba(0,0,0,0.5)]"
                          >
                            {t(`badge.${b}`)}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="text-right">
                      <motion.p
                        key={r.points}
                        initial={{ scale: 1.25 }}
                        animate={{ scale: 1 }}
                        className={`score ${i < 3 ? "text-5xl md:text-6xl" : "text-4xl"}`}
                      >
                        {r.points}
                      </motion.p>
                      <p className="text-[11px] font-semibold text-white/60">{t("drinksN", { n: r.alcohol })}</p>
                    </div>
                  </motion.li>
                </Fragment>
              ))}
            </ul>
          </section>

          <aside>
            <p className="section-label mb-3">{t("feed")}</p>
            <ul className="flex flex-col gap-2">
              <AnimatePresence initial={false}>
                {drinks.slice(0, 8).map((d) => (
                  <motion.li
                    key={d.id}
                    initial={{ opacity: 0, y: -12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    layout
                    className="panel p-3 text-sm font-semibold"
                  >
                    {t("feedItem", { name: names.get(d.player_id) ?? "?", kind: t(`kind.${d.kind}`) })}
                    <span className="ml-2 text-[10px] font-semibold text-white/50">{ago(d.created_at)}</span>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          </aside>
        </div>
      </main>
    </>
  );
}

function Stat({ label, value, accent, className = "" }: { label: string; value: string; accent?: boolean; className?: string }) {
  return (
    <div className={`panel p-4 md:p-6 ${className}`}>
      <p className="section-label">{label}</p>
      <motion.p
        key={value}
        initial={{ scale: 1.15 }}
        animate={{ scale: 1 }}
        className={`mt-1 origin-left text-5xl md:text-6xl ${accent ? "score" : "title-game [-webkit-text-stroke:2px_var(--sb-black)]"}`}
      >
        {value}
      </motion.p>
    </div>
  );
}
