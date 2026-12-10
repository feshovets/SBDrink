"use client";

import { portionCount, setPortionIndex, usePortionIndex } from "@/lib/portion";
import { useKinds } from "@/lib/useKinds";
import { useT } from "@/lib/i18n";

// One switch for the serving size of every drink card.
export function SizeSwitch({ className = "" }: { className?: string }) {
  const t = useT();
  const { kinds } = useKinds();
  const count = portionCount(kinds);
  const pick = Math.min(usePortionIndex(), count - 1);
  return (
    <div
      role="radiogroup"
      aria-label={t("sizeGroup")}
      className={`grid gap-1 rounded-xl bg-black/40 p-1 ${className}`}
      style={{ gridTemplateColumns: `repeat(${count}, 1fr)` }}
    >
      {["S", "M", "L"].slice(0, count).map((letter, i) => (
        <button
          key={letter}
          role="radio"
          aria-checked={pick === i}
          onClick={() => setPortionIndex(i)}
          className={`min-h-11 rounded-lg px-1 transition-colors ${
            pick === i ? "bg-[#f4ece6] text-[#180c07]" : "text-white/70 active:bg-white/10"
          }`}
        >
          <span className="text-base font-extrabold">{letter}</span>
          <span className={`ml-1.5 text-xs font-medium ${pick === i ? "text-[#180c07]/65" : "text-white/45"}`}>
            {t(`size${letter}`)}
          </span>
        </button>
      ))}
    </div>
  );
}
