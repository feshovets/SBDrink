"use client";

import { useState } from "react";
import { breakdownByDay, breakdownByKind, pureAlcoholMl, type MiniDrink } from "@/lib/breakdown";
import { fmtUnits, kindTint, unitWord, type KindMap } from "@/lib/kinds";
import { useT } from "@/lib/i18n";
import { DrinkIcon } from "./DrinkIcon";

type View = "drinks" | "days";

// The "Графік" tab: one stacked bar, then the intake by drink or by day.
export function Breakdown({ drinks, kinds }: { drinks: MiniDrink[]; kinds: KindMap }) {
  const t = useT();
  const [view, setView] = useState<View>("drinks");
  const slices = breakdownByKind(drinks, kinds);
  const days = breakdownByDay(drinks, kinds);
  const total = slices.reduce((s, x) => s + x.units, 0);
  const maxDay = Math.max(0.25, ...days.map((d) => d.units));
  const lastActive = days.reduce((acc, d, i) => (d.units > 0 ? i : acc), -1);

  if (total <= 0) return <p className="note px-1 py-6 text-center">{t("noDrinksYet")}</p>;

  return (
    <div className="panel flex flex-col gap-3 p-4">
      <div className="flex h-2.5 gap-px overflow-hidden rounded-full bg-white/10" role="img" aria-label={t("breakdown")}>
        {slices.map((s) => (
          <span key={s.kind} style={{ width: `${(s.units / total) * 100}%`, background: kindTint(s.color) }} />
        ))}
      </div>

      <div className="grid grid-cols-2 gap-1 rounded-[10px] bg-black/30 p-1" role="tablist">
        {(["drinks", "days"] as const).map((x) => (
          <button
            key={x}
            role="tab"
            aria-selected={view === x}
            onClick={() => setView(x)}
            className={`min-h-9 rounded-lg text-sm font-semibold ${view === x ? "bg-white/15 text-white" : "text-white/55"}`}
          >
            {x === "drinks" ? t("tabDrinks") : t("tabDays")}
          </button>
        ))}
      </div>

      {view === "drinks" ? (
        <ul className="flex flex-col gap-2">
          {slices.map((s) => (
            <li key={s.kind} className="flex items-center gap-2.5 text-sm">
              <span style={{ color: kindTint(s.color) }}>
                <DrinkIcon name={s.icon} className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1 truncate font-medium">{s.label}</span>
              <span className="text-white/60">{s.count}×</span>
              <span className="w-[5.5rem] text-right font-semibold tabular-nums">
                {fmtUnits(s.units)} <span className="text-xs font-medium text-white/60">{unitWord(s.units)}</span>
              </span>
              <span className="w-9 text-right text-xs tabular-nums text-white/55">{Math.round((s.units / total) * 100)}%</span>
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex h-32 items-end justify-around gap-2">
          {days.map((d, i) => (
            <div key={d.key} className="flex h-full min-w-0 max-w-[56px] flex-1 flex-col items-center justify-end gap-1">
              <span className="text-xs font-semibold tabular-nums text-white/80">{d.units > 0 ? fmtUnits(d.units) : "–"}</span>
              <span
                className={`w-full rounded-t-md ${i === lastActive ? "bg-[#ffd34d]" : d.units > 0 ? "bg-white/35" : "bg-white/10"}`}
                style={{ height: `${d.units > 0 ? Math.max(6, (d.units / maxDay) * 72) : 3}px` }}
              />
              <span className="text-[11px] text-white/60">{d.label}</span>
            </div>
          ))}
        </div>
      )}

      <p className="text-xs leading-snug text-white/55">
        {t("pureAlcohol", { n: pureAlcoholMl(total) })} · {t("unitDef")}
      </p>
    </div>
  );
}
