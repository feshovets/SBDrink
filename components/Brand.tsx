// Scoutbytes wordmark: stacked-bars mark + one-word name (matches the brand logo).
export function Brand({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg viewBox="0 0 30 18" className="h-[18px] w-[30px]" aria-hidden>
        <rect x="3" y="0" width="27" height="4.4" rx="1" fill="#f4ece6" />
        <rect x="0" y="6.8" width="12" height="4.4" rx="1" fill="#e45a1f" />
        <rect x="14" y="6.8" width="16" height="4.4" rx="1" fill="#f4ece6" />
        <rect x="6" y="13.6" width="24" height="4.4" rx="1" fill="#f4ece6" />
        <rect x="0" y="13.6" width="4" height="4.4" rx="1" fill="#e45a1f" />
      </svg>
      <span className="brand-word">Scoutbytes</span>
    </span>
  );
}
