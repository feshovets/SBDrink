function SantaHat({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 220 130" className={className} aria-hidden>
      <path
        d="M20 100 C 30 40, 90 6, 150 14 C 170 17, 182 30, 176 46 C 168 66, 196 84, 200 100 Z"
        fill="#e32b2b"
        stroke="#180c07"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <path d="M62 52 C 80 30, 112 22, 140 24" fill="none" stroke="#ff7a7a" strokeWidth="6" strokeLinecap="round" opacity=".7" />
      <rect x="6" y="88" width="204" height="34" rx="17" fill="#fff" stroke="#180c07" strokeWidth="5" />
      <circle cx="176" cy="30" r="17" fill="#fff" stroke="#180c07" strokeWidth="5" />
    </svg>
  );
}

// A wine glass shaped like a letter "I": the bowl is the dot, the stem is the bar.
function GlassI() {
  return (
    <svg viewBox="0 0 40 100" className="inline-block h-[1.02em] w-[0.5em] translate-y-[0.06em] align-baseline" aria-hidden>
      <defs>
        <clipPath id="bowl">
          <path d="M6 6 H34 C35 36 28 50 20 50 C12 50 5 36 6 6 Z" />
        </clipPath>
      </defs>
      <rect x="0" y="22" width="40" height="40" fill="#e32b2b" clipPath="url(#bowl)" />
      <path
        d="M6 6 H34 C35 36 28 50 20 50 C12 50 5 36 6 6 Z"
        fill="none"
        stroke="#fff"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <path d="M20 50 V88 M8 92 H32" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}

export function Hero() {
  return (
    <header className="relative flex flex-col items-start gap-3 md:gap-4">
      <span className="inline-flex items-center gap-2 rounded-full bg-sb-orange px-3 py-1 text-xs font-extrabold uppercase italic tracking-wider text-white shadow-[0_3px_0_#180c07] md:text-sm">
        ScoutBytes <span className="opacity-70">×</span> Christmas
      </span>

      <h1 className="title-xmas relative mt-10 text-5xl sm:text-7xl md:mt-14 md:text-8xl">
        <SantaHat className="pointer-events-none absolute -top-[0.42em] left-[3.55em] h-[0.6em] rotate-6" />
        <span className="block">Drink up</span>
        <span className="block whitespace-nowrap text-[0.62em] leading-[1.05]">
          <span className="mr-[0.25em] inline-block h-[2px] w-[0.8em] translate-y-[-0.2em] bg-white/70" />
          it&apos;s chr<GlassI />stmas
        </span>
      </h1>
    </header>
  );
}
