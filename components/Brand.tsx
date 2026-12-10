"use client";

import { motion, type LegacyAnimationControls } from "framer-motion";

// Plain "Scoutbytes" wordmark with a little Christmas tree at the end: Scoutbytes🎄
// Easter egg: tap the logo and the tree shakes while its ornaments (and the garland) glow at random.
function Tree({ controls, glow, onClick }: { controls?: LegacyAnimationControls; glow: number; onClick?: (e: React.MouseEvent) => void }) {
  return (
    <motion.svg
      viewBox="0 0 16 26"
      className="ml-[0.2em] inline-block h-[1.2em] w-[0.74em] cursor-pointer align-[-0.1em]"
      style={{ originX: 0.5, originY: 1 }} // sways from the trunk
      animate={controls}
      onClick={onClick}
      aria-hidden
    >
      <rect x="6.6" y="22.6" width="2.8" height="3.4" rx=".4" fill="#9a6a3c" />
      <polygon points="8,13 15.5,23.5 0.5,23.5" fill="#2f9a6d" />
      <polygon points="8,9 14,18 2,18" fill="#3aae7e" />
      <polygon points="8,5 12.6,12 3.4,12" fill="#4cc593" />
      <polygon points="8,0.4 9.1,2.9 11.7,3.1 9.7,4.8 10.3,7.3 8,6 5.7,7.3 6.3,4.8 4.3,3.1 6.9,2.9" fill="#ffd34d" />
      {/* a new key per tap restarts the ornaments' flare; each one starts at its own moment */}
      <g key={glow} className={glow > 0 ? "orn-flare" : ""}>
        <circle className="orn" style={{ ["--orn-delay" as string]: "0.15s" }} cx="6" cy="20" r="1" fill="#e32b2b" />
        <circle className="orn" style={{ ["--orn-delay" as string]: "0.55s" }} cx="10.4" cy="16" r="1" fill="#ffd34d" />
        <circle className="orn" style={{ ["--orn-delay" as string]: "0.3s" }} cx="8" cy="11" r=".8" fill="#f4ece6" />
      </g>
    </motion.svg>
  );
}

export function Brand({
  className = "",
  treeControls,
  glow = 0,
  onTreeClick,
}: {
  className?: string;
  treeControls?: LegacyAnimationControls;
  glow?: number;
  onTreeClick?: (e: React.MouseEvent) => void;
}) {
  return (
    <span role="img" aria-label="Scoutbytes" className={`brand-word ${className}`}>
      Scoutbytes
      <Tree controls={treeControls} glow={glow} onClick={onTreeClick} />
    </span>
  );
}
