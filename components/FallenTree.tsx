// A toppled Christmas tree lying on its side (party aftermath): decorative, sits behind the header.
export function FallenTree({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 420 200" className={className} aria-hidden>
      <g transform="rotate(-4 210 100)">
        <ellipse cx="215" cy="178" rx="195" ry="10" fill="#000" opacity=".35" />
        {/* trunk + cut face */}
        <rect x="14" y="88" width="54" height="28" rx="4" fill="#6a4429" />
        <ellipse cx="16" cy="102" rx="8" ry="14" fill="#c99a63" />
        <ellipse cx="16" cy="102" rx="4" ry="8" fill="none" stroke="#8d6538" strokeWidth="2" />
        {/* tiers, apex pointing right */}
        <g strokeLinejoin="round" strokeWidth="3" stroke="#2f9a6d">
          <path d="M58 40 L206 102 L58 164 Z" fill="#1d6446" />
          <path d="M130 52 L282 102 L130 152 Z" fill="#247a55" />
          <path d="M222 64 L352 102 L222 140 Z" fill="#1d6446" />
        </g>
        {/* baubles still on the tree */}
        <circle cx="96" cy="102" r="9" fill="#e32b2b" />
        <circle cx="150" cy="70" r="7" fill="#ffd34d" />
        <circle cx="160" cy="134" r="7" fill="#f4ece6" />
        <circle cx="196" cy="88" r="6" fill="#ffd34d" />
        <circle cx="246" cy="102" r="8" fill="#e32b2b" />
        {/* broken-off star and rolled baubles */}
        <g transform="translate(378 146) rotate(22)">
          <polygon points="0,-16 4.7,-5 16,-5 7,2.5 10,14 0,7 -10,14 -7,2.5 -16,-5 -4.7,-5" fill="#ffd34d" />
        </g>
        <circle cx="396" cy="170" r="9" fill="#e32b2b" />
        <circle cx="352" cy="176" r="6" fill="#ffd34d" />
      </g>
    </svg>
  );
}
