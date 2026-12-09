// Text-only wordmark. The logo mark lives in the menu button (see NavMenu).
export function Brand({ className = "" }: { className?: string }) {
  return <span className={`brand-word ${className}`}>Scoutbytes</span>;
}
