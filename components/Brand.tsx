// Plain "Scoutbytes" wordmark with a little Christmas tree at the end: Scoutbytes🎄
function Tree() {
  return (
    <svg viewBox="0 0 16 26" className="ml-[0.2em] inline-block h-[1.2em] w-[0.74em] align-[-0.1em]" aria-hidden>
      <rect x="6.6" y="22.6" width="2.8" height="3.4" rx=".4" fill="#9a6a3c" />
      <polygon points="8,13 15.5,23.5 0.5,23.5" fill="#2f9a6d" />
      <polygon points="8,9 14,18 2,18" fill="#3aae7e" />
      <polygon points="8,5 12.6,12 3.4,12" fill="#4cc593" />
      <polygon points="8,0.4 9.1,2.9 11.7,3.1 9.7,4.8 10.3,7.3 8,6 5.7,7.3 6.3,4.8 4.3,3.1 6.9,2.9" fill="#ffd34d" />
      <circle cx="6" cy="20" r="1" fill="#e32b2b" />
      <circle cx="10.4" cy="16" r="1" fill="#ffd34d" />
      <circle cx="8" cy="11" r=".8" fill="#f4ece6" />
    </svg>
  );
}

export function Brand({ className = "" }: { className?: string }) {
  return (
    <span role="img" aria-label="Scoutbytes" className={`brand-word ${className}`}>
      Scoutbytes
      <Tree />
    </span>
  );
}
