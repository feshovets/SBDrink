// Pure white hamburger. When `open`, it folds into an X.
export function MenuIcon({ open = false, className = "" }: { open?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 28 20" className={`${open ? "mi-open" : ""} ${className}`} aria-hidden>
      <rect className="mi-bar mi-0" x="0" y="0" width="28" height="4.2" rx="2.1" fill="#fff" />
      <rect className="mi-bar mi-1" x="0" y="7.9" width="28" height="4.2" rx="2.1" fill="#fff" />
      <rect className="mi-bar mi-2" x="0" y="15.8" width="28" height="4.2" rx="2.1" fill="#fff" />
    </svg>
  );
}
