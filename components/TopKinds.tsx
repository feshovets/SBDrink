"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { kindTint, type KindDef } from "@/lib/kinds";
import { useT } from "@/lib/i18n";
import { DrinkIcon } from "./DrinkIcon";

const GAP = 6; // matches gap-1.5
const MAX_LINES = 2;

function Chip({ k, n, ...rest }: { k: KindDef; n: number } & React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      {...rest}
      className="chip flex shrink-0 grow items-center justify-center gap-1.5 px-2.5 py-1"
      style={{ color: kindTint(k.color) }}
    >
      <DrinkIcon name={k.icon} className="h-5 w-5" />
      <span className="text-[13px] font-medium text-white/60">{k.label}</span>
      <b className="text-[15px] font-bold tabular-nums text-white">{n}</b>
    </span>
  );
}

// The most-drunk kinds that fit in two lines (each line stretches to the full width),
// plus a static "+N" for the rest.
export function TopKinds({ kinds, counts }: { kinds: KindDef[]; counts: Record<string, number> }) {
  const t = useT();
  const rowRef = useRef<HTMLDivElement>(null);
  const meterRef = useRef<HTMLDivElement>(null);
  // fit: how many chips are shown; split: chips in the first of two balanced lines (0 = single line).
  const [layout, setLayout] = useState({ fit: kinds.length, split: 0 });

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
      const moreW = meter.querySelector<HTMLElement>("[data-more]")?.offsetWidth ?? 40;
      const avail = row.clientWidth;
      const sum = (a: number[]) => a.reduce((acc, w) => acc + w, 0) + GAP * Math.max(0, a.length - 1);
      const withMore = (n: number) => (n < widths.length ? [...widths.slice(0, n), moreW] : widths.slice(0, n));
      // Greedy line packing: do the first n chips (plus the "+N" chip when some are hidden) fit in MAX_LINES?
      const fits = (n: number) => {
        let lines = 1;
        let used = 0;
        for (const w of withMore(n)) {
          const need = used ? used + GAP + w : w;
          if (need > avail) {
            lines++;
            used = w;
          } else used = need;
        }
        return lines <= MAX_LINES;
      };
      let fit = 1;
      for (let n = widths.length; n >= 1; n--) {
        if (fits(n)) {
          fit = n;
          break;
        }
      }
      // Two lines: split where both lines have nearly the same width, so no lone chip stretches across a row.
      const items = withMore(fit);
      let split = 0;
      if (sum(items) > avail) {
        let best = Infinity;
        for (let i = 1; i < items.length; i++) {
          const a = sum(items.slice(0, i));
          const b = sum(items.slice(i));
          if (a <= avail && b <= avail && Math.abs(a - b) < best) {
            best = Math.abs(a - b);
            split = i;
          }
        }
        if (!split) split = Math.ceil(items.length / 2);
      }
      setLayout((p) => (p.fit === fit && p.split === split ? p : { fit, split }));
    };
    const ro = new ResizeObserver(measure);
    ro.observe(row);
    ro.observe(meter);
    return () => ro.disconnect();
  }, [sorted]);

  const hidden = sorted.length - layout.fit;
  const els = sorted.slice(0, layout.fit).map(({ k, n }) => <Chip key={k.kind} k={k} n={n} />);
  if (hidden > 0) {
    els.push(
      <span
        key="more"
        role="img"
        aria-label={t("moreDrinks", { n: hidden })}
        className="chip flex shrink-0 items-center justify-center px-3 py-1 text-[13px] font-semibold text-white/65"
      >
        +{hidden}
      </span>,
    );
  }
  const lines = layout.split ? [els.slice(0, layout.split), els.slice(layout.split)] : [els];

  return (
    <div className="relative">
      <div ref={rowRef} className="flex flex-col gap-1.5">
        {lines.map((line, i) => (
          <div key={i} className="flex gap-1.5">
            {line}
          </div>
        ))}
      </div>
      {/* Invisible copy used only to measure natural chip widths; clipped so it never affects layout. */}
      <div aria-hidden className="pointer-events-none invisible absolute left-0 top-0 h-0 w-full overflow-hidden">
        <div ref={meterRef} className="flex w-max gap-1.5 whitespace-nowrap">
          {sorted.map(({ k, n }) => (
            <Chip key={k.kind} k={k} n={n} data-chip />
          ))}
          <span data-more className="chip px-3 py-1 text-[13px] font-semibold">
            +9
          </span>
        </div>
      </div>
    </div>
  );
}
