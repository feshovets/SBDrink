"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { kindTint, type KindDef } from "@/lib/kinds";
import { useT } from "@/lib/i18n";
import { DrinkIcon } from "./DrinkIcon";

const GAP = 8;
const MAX_VISIBLE = 4; // "a few top ones", however wide the screen is

function Chip({ k, n, ...rest }: { k: KindDef; n: number } & React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      {...rest}
      className="chip flex shrink-0 items-center gap-1.5 px-3 py-1.5"
      style={{ color: kindTint(k.color) }}
    >
      <DrinkIcon name={k.icon} className="h-5 w-5" />
      <span className="text-[13px] font-medium text-white/60">{k.label}</span>
      <b className="text-[15px] font-bold tabular-nums text-white">{n}</b>
    </span>
  );
}

// One line: the most-drunk kinds that fit, then a "+N" chip that expands the rest.
export function TopKinds({ kinds, counts }: { kinds: KindDef[]; counts: Record<string, number> }) {
  const t = useT();
  const rowRef = useRef<HTMLDivElement>(null);
  const meterRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(kinds.length);
  const [expanded, setExpanded] = useState(false);

  const sorted = useMemo(
    () =>
      kinds
        .map((k, i) => ({ k, i, n: counts[k.kind] ?? 0 }))
        .sort((a, b) => b.n - a.n || a.i - b.i),
    [kinds, counts],
  );

  useEffect(() => {
    const row = rowRef.current;
    const meter = meterRef.current;
    if (!row || !meter) return;
    const measure = () => {
      const widths = Array.from(meter.querySelectorAll<HTMLElement>("[data-chip]")).map((e) => e.offsetWidth);
      const moreW = meter.querySelector<HTMLElement>("[data-more]")?.offsetWidth ?? 48;
      const avail = row.clientWidth;
      const total = widths.reduce((a, w) => a + w, 0) + GAP * Math.max(0, widths.length - 1);
      if (total <= avail) return setFit(Math.min(widths.length, MAX_VISIBLE));
      let used = 0;
      let n = 0;
      for (let i = 0; i < widths.length; i++) {
        const next = used + (i ? GAP : 0) + widths[i];
        if (next + GAP + moreW <= avail) {
          used = next;
          n = i + 1;
        } else break;
      }
      setFit(Math.max(1, Math.min(n, MAX_VISIBLE)));
    };
    const ro = new ResizeObserver(measure);
    ro.observe(row);
    ro.observe(meter);
    return () => ro.disconnect();
  }, [sorted]);

  const hidden = sorted.length - fit;
  const shown = expanded ? sorted : sorted.slice(0, fit);

  return (
    <div className="relative">
      <div ref={rowRef} className={`flex gap-2 ${expanded ? "flex-wrap" : "flex-nowrap overflow-hidden"}`}>
        {shown.map(({ k, n }) => (
          <Chip key={k.kind} k={k} n={n} />
        ))}
        {hidden > 0 && (
          <button
            onClick={() => setExpanded(!expanded)}
            aria-expanded={expanded}
            aria-label={t("moreDrinks", { n: hidden })}
            className="chip relative shrink-0 px-3.5 py-1.5 text-[13px] font-semibold text-white/75 before:absolute before:-inset-1.5"
          >
            {expanded ? t("less") : `+${hidden}`}
          </button>
        )}
      </div>
      {/* Invisible copy used only to measure chip widths; clipped so it never affects layout. */}
      <div aria-hidden className="pointer-events-none invisible absolute left-0 top-0 h-0 w-full overflow-hidden">
        <div ref={meterRef} className="flex w-max gap-2 whitespace-nowrap">
          {sorted.map(({ k, n }) => (
            <Chip key={k.kind} k={k} n={n} data-chip />
          ))}
          <span data-more className="chip px-3.5 py-1.5 text-[13px] font-semibold">
            +9
          </span>
        </div>
      </div>
    </div>
  );
}
