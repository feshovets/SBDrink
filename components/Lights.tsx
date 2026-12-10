"use client";

import { useGlow } from "@/lib/lightsGlow";

// The Christmas lights garland: real bulbs, so each one can glow on its own.
// Idle: a slow, uneven twinkle. After a tap on the logo: a burst of random flares.
// Bulb timings are derived from the bulb's index (not Math.random), so server and client markup match.
const COLORS = ["var(--xmas-red)", "var(--gold)", "var(--xmas-green)", "var(--sb-orange)"];
const BULBS = Array.from({ length: 72 }, (_, i) => {
  const h = (i * 2654435761) >>> 0; // cheap deterministic hash
  const r1 = ((h >>> 3) % 1000) / 1000;
  const r2 = ((h >>> 13) % 1000) / 1000;
  const r3 = ((h >>> 21) % 1000) / 1000;
  return {
    color: COLORS[i % COLORS.length],
    idleDur: 2.6 + r1 * 3.2, // each bulb breathes at its own pace
    idleDelay: -r2 * 5,
    flareDelay: r3 * 2.2, // when it flares during the burst
  };
});

export function Lights() {
  const glow = useGlow();
  return (
    // a new key per tap restarts the finite flare animation on every bulb
    <div key={glow} className={`lights-strip ${glow > 0 ? "lights-party" : ""}`} aria-hidden>
      {BULBS.map((b, i) => (
        <i
          key={i}
          className="bulb"
          style={{
            ["--c" as string]: b.color,
            ["--idle" as string]: `${b.idleDur}s`,
            ["--idle-delay" as string]: `${b.idleDelay}s`,
            ["--flare-delay" as string]: `${b.flareDelay}s`,
          }}
        />
      ))}
    </div>
  );
}
