"use client";

import { useState } from "react";
import { breakdownByKind, pureAlcoholMl, type MiniDrink } from "@/lib/breakdown";
import { fmtUnits, fmtVolume, kindTint, unitWord, type KindMap } from "@/lib/kinds";
import { liverFact } from "@/lib/science";
import { useT } from "@/lib/i18n";
import { DrinkIcon } from "./DrinkIcon";

const VISIBLE = 5;

// The stats view, as a small "your night" recap: the favourite drink first, the split as proof, the liver joke
// as the punchline, and the unit maths tucked away behind a tap.
export function Breakdown({ drinks, kinds }: { drinks: MiniDrink[]; kinds: KindMap }) {
  const t = useT();
  const [all, setAll] = useState(false);
  const [how, setHow] = useState(false);
  const slices = breakdownByKind(drinks, kinds);
  const total = slices.reduce((s, x) => s + x.units, 0);

  if (total <= 0) return <p className="note px-1 py-10 text-center">{t("noDrinksYet")}</p>;

  const top = slices[0];
  const shown = all ? slices : slices.slice(0, VISIBLE);
  const hidden = slices.length - VISIBLE;
  const fact = liverFact(total);
  const [before, after] = fact.text.split(fact.dur);

  return (
    <div className="flex flex-col gap-4 pt-1">
      {/* Headline: the favourite (or the only drink so far). */}
      <div className="px-0.5">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-white/50">
          {slices.length > 1 ? t("topPick") : t("onlyPick")}
        </p>
        <p className="mt-1.5 flex items-center gap-2.5 text-xl font-bold text-[#f4ece6]">
          <span style={{ color: kindTint(top.color) }}>
            <DrinkIcon name={top.icon} className="h-6 w-6" />
          </span>
          <span className="min-w-0 truncate">{top.label}</span>
          <span className="shrink-0 text-base font-semibold text-white/60">· {top.count}×</span>
        </p>
      </div>

      <div className="rounded-[10px] border border-white/12 bg-[#241109] p-4 shadow-[0_3px_0_rgba(0,0,0,0.45)]">
        <div className="flex h-2 gap-px overflow-hidden rounded-full bg-white/10" role="img" aria-label={t("breakdown")}>
          {slices.map((s) => (
            <span key={s.kind} className="min-w-[3px]" style={{ width: `${(s.units / total) * 100}%`, background: kindTint(s.color) }} />
          ))}
        </div>

        <ul className="mt-4 flex flex-col">
          {shown.map((s, i) => (
            <li key={s.kind} className="flex h-11 items-center gap-3 border-t border-white/[0.08] first:border-t-0 text-sm">
              <span className="shrink-0" style={{ color: kindTint(s.color) }}>
                <DrinkIcon name={s.icon} className="h-5 w-5" />
              </span>
              <span title={s.label} className={`min-w-0 flex-1 truncate ${i === 0 ? "font-semibold text-[#f4ece6]" : "text-[#f4ece6]/80"}`}>
                {s.label}
              </span>
              <span className="shrink-0 font-medium tabular-nums text-[#f4ece6]">
                {s.shots ? (
                  <>
                    {fmtUnits(s.units)} <span className="text-xs font-medium text-white/60">{unitWord(s.units)}</span>
                  </>
                ) : (
                  fmtVolume(s.ml)
                )}
              </span>
            </li>
          ))}
        </ul>
        {hidden > 0 && (
          <button onClick={() => setAll((v) => !v)} className="mt-2 min-h-9 text-xs font-semibold text-white/60 underline underline-offset-2">
            {all ? t("lessRows") : t("moreRows", { n: hidden })}
          </button>
        )}
      </div>

      <div className="rounded-[10px] border border-white/12 bg-[#241109] p-4 shadow-[0_3px_0_rgba(0,0,0,0.45)]">
        <p className="text-[11px] font-semibold tracking-wider text-white/50">{t("scienceTitle")}</p>
        <p className="mt-2 font-serif text-[15px] italic leading-relaxed text-[#f4ece6]/90">
          {before}
          <b className="font-semibold text-[#f4ece6]">{fact.dur}</b>
          {after}
        </p>
      </div>

      <div className="px-0.5 pb-4">
        <button onClick={() => setHow((v) => !v)} aria-expanded={how} className="min-h-9 text-xs text-white/50 underline underline-offset-2">
          {t("howWeCount")}
        </button>
        {how && (
          <p className="mt-1 text-xs leading-relaxed text-white/55">
            {t("pureAlcohol", { n: pureAlcoholMl(total) })} · {t("unitDef")}
          </p>
        )}
      </div>
    </div>
  );
}
