// Flopped Santa hat: tall cone whose tip folds over to the side, a pom hanging
// off the end and a scalloped fur brim. Drawn as "sticker" shapes (dark outline
// layer under a flat fill layer) so it stays readable on top of the white letter.
function SantaHat({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 260 200" className={className} aria-hidden>
      <defs>
        <g id="hat-cone">
          <path d="M34 142 C36 82 80 38 138 32 C186 28 220 54 226 90 C206 76 184 80 174 100 C168 114 176 128 188 142 Z" />
        </g>
        <g id="hat-fur">
          <rect x="14" y="128" width="190" height="40" rx="20" />
          <circle cx="32" cy="162" r="14" />
          <circle cx="66" cy="168" r="14" />
          <circle cx="102" cy="170" r="14" />
          <circle cx="138" cy="168" r="14" />
          <circle cx="174" cy="162" r="14" />
          <circle cx="40" cy="134" r="12" />
          <circle cx="192" cy="134" r="12" />
        </g>
        <g id="hat-pom">
          <circle cx="226" cy="108" r="22" />
        </g>
      </defs>

      {/* outline layer */}
      <g fill="#180c07" stroke="#180c07" strokeWidth="12" strokeLinejoin="round">
        <use href="#hat-cone" />
        <use href="#hat-pom" />
        <use href="#hat-fur" />
      </g>

      {/* colour layer */}
      <use href="#hat-cone" fill="#e32b2b" />
      <path
        d="M226 90 C206 76 184 80 174 100 C168 114 176 128 188 142 L150 142 C150 118 172 96 226 90 Z"
        fill="#b81c1c"
      />
      <path d="M52 112 C58 80 86 54 126 46" fill="none" stroke="#ff8f8f" strokeWidth="7" strokeLinecap="round" opacity=".8" />
      <use href="#hat-pom" fill="#fff" />
      <path d="M214 100 C216 94 222 90 228 90" fill="none" stroke="#e1e1ea" strokeWidth="5" strokeLinecap="round" />
      <use href="#hat-fur" fill="#fff" />
      <path d="M30 150 H192" stroke="#ececf2" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

// A wine glass shaped like a letter "I": the bowl is the dot, the stem is the bar.
function GlassI() {
  return (
    <svg viewBox="0 0 40 100" className="inline-block h-[1.1em] w-[0.55em] translate-y-[0.06em] align-baseline" aria-hidden>
      <defs>
        <clipPath id="bowl">
          <path d="M6 6 H34 C35 36 28 50 20 50 C12 50 5 36 6 6 Z" />
        </clipPath>
      </defs>
      <rect x="0" y="22" width="40" height="40" fill="#e32b2b" clipPath="url(#bowl)" />
      <path d="M6 6 H34 C35 36 28 50 20 50 C12 50 5 36 6 6 Z" fill="none" stroke="#fff" strokeWidth="6.5" strokeLinejoin="round" />
      <path d="M20 50 V88 M8 92 H32" stroke="#fff" strokeWidth="8" strokeLinecap="round" />
    </svg>
  );
}

export function Hero() {
  return (
    <h1 className="title-xmas relative mt-8 text-[clamp(2.6rem,15vw,3.6rem)] sm:text-8xl md:mt-12 lg:text-[8.5rem]">
      <span className="block">
        Drink u
        <span className="relative inline-block">
          p
          <SantaHat className="pointer-events-none absolute -top-[0.46em] left-[-0.38em] w-[1.25em] origin-[40%_80%] rotate-[9deg]" />
        </span>
      </span>
      <span className="ml-[0.9em] block whitespace-nowrap text-[0.62em] leading-[1.05]">
        it&apos;s chr<GlassI />stmas
      </span>
    </h1>
  );
}
