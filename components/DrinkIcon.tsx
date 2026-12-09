import type { ReactNode } from "react";
import type { IconName } from "@/lib/kinds";

// Minimalist drink icons. Rules live in docs/icon-guidelines.md:
// 24x24 grid, 2px safe margin, 1.75 stroke, round caps/joins, no fills, currentColor.
const PATHS: Record<IconName, ReactNode> = {
  beer: (
    <>
      <path d="M5.5 8.5h9.5v9.5a2.5 2.5 0 0 1-2.5 2.5H8a2.5 2.5 0 0 1-2.5-2.5V8.5z" />
      <path d="M15 10.5h1.5a2.5 2.5 0 0 1 2.5 2.5v1.5a2.5 2.5 0 0 1-2.5 2.5H15" />
      <path d="M5.5 8.5a2.3 2.3 0 0 1 2-3.4 2.9 2.9 0 0 1 5.2-.4A2.4 2.4 0 0 1 15 8.5" />
      <path d="M9 12.5v4M12 12.5v4" />
    </>
  ),
  whisky: (
    <>
      <path d="M5.5 4.5h13l-1.3 13.6a2 2 0 0 1-2 1.9H8.8a2 2 0 0 1-2-1.9L5.5 4.5z" />
      <path d="M6.1 10.5h11.8" />
      <rect x="9.6" y="13" width="3.8" height="3.8" rx=".8" />
    </>
  ),
  jager: (
    <>
      <path d="M12 21v-5.5" />
      <path d="M12 15.5c-3.5 0-5.5-2.5-5.5-6V4M6.5 9H3.8M6.5 6.2 4.2 4.6" />
      <path d="M12 15.5c3.5 0 5.5-2.5 5.5-6V4M17.5 9h2.7M17.5 6.2l2.3-1.6" />
      <path d="M12 6.5v5M9.8 8.6h4.4" />
    </>
  ),
  wine: (
    <>
      <path d="M7.5 3.5h9c0 5.2-1.4 8.2-4.5 8.2s-4.5-3-4.5-8.2z" />
      <path d="M12 11.7V20M8.5 20.5h7M7.8 7.5h8.4" />
    </>
  ),
  cocktail: (
    <>
      <path d="M4.5 4.5h15L12 12.5 4.5 4.5z" />
      <path d="M12 12.5V20M8.5 20.5h7" />
      <circle cx="9.4" cy="7.1" r="1.1" />
      <path d="M17.5 2.5 12.4 8.6" />
    </>
  ),
  shot: (
    <>
      <path d="M7.5 4h9l-1.1 14.8a1.8 1.8 0 0 1-1.8 1.7h-3.2a1.8 1.8 0 0 1-1.8-1.7L7.5 4z" />
      <path d="M7.9 9.5h8.2" />
    </>
  ),
  champagne: (
    <>
      <path d="M9.5 3.5h5c0 5.5-.5 8.2-2.5 8.2s-2.5-2.7-2.5-8.2z" />
      <path d="M12 11.7V20M8.8 20.5h6.4" />
      <circle cx="11" cy="7" r=".5" fill="currentColor" />
      <circle cx="13" cy="9" r=".5" fill="currentColor" />
    </>
  ),
  highball: (
    <>
      <path d="M7.5 3.5h9l-1 15.8a1.8 1.8 0 0 1-1.8 1.7h-3.4a1.8 1.8 0 0 1-1.8-1.7l-1-15.8z" />
      <path d="M7.9 10h8.2M13.5 8.5 16.5 2" />
    </>
  ),
  bottle: (
    <>
      <path d="M10 3h4v3.5c0 1.2 2.2 2.2 2.2 5V19a2 2 0 0 1-2 2H9.8a2 2 0 0 1-2-2v-7.5c0-2.8 2.2-3.8 2.2-5V3z" />
      <path d="M7.8 14h8.4" />
    </>
  ),
  can: (
    <>
      <path d="M7.5 5.5h9v13a1.5 1.5 0 0 1-1.5 1.5H9a1.5 1.5 0 0 1-1.5-1.5v-13z" />
      <path d="M7.5 5.5l1.2-2h6.6l1.2 2M7.5 9.5h9M7.5 15.5h9" />
    </>
  ),
  mug: (
    <>
      <path d="M5.5 10h10v6.5a3.5 3.5 0 0 1-3.5 3.5H9a3.5 3.5 0 0 1-3.5-3.5V10z" />
      <path d="M15.5 11.5h1.2a2.4 2.4 0 0 1 0 4.8h-1.2" />
      <path d="M8.5 3.5c-1 1.3 1 2.3 0 3.6M12.5 3.5c-1 1.3 1 2.3 0 3.6" />
    </>
  ),
  water: (
    <>
      <path d="M12 3.5c3.4 4 5.8 6.8 5.8 9.8a5.8 5.8 0 0 1-11.6 0c0-3 2.4-5.8 5.8-9.8z" />
      <path d="M9.3 14a3 3 0 0 0 2.2 2.6" />
    </>
  ),
};

export function DrinkIcon({ name, className = "h-6 w-6" }: { name: IconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      {PATHS[name]}
    </svg>
  );
}
