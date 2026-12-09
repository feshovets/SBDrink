import confetti, { type Options } from "canvas-confetti";

// Skips the burst for people who asked their OS for reduced motion.
export function fireConfetti(opts: Options) {
  if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  confetti(opts);
}
