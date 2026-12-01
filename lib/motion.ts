// Shared motion settings, so every animation on the site moves the same way.

// Fast start, long soft settle.
export const EASE = [0.22, 1, 0.36, 1] as const;

// Scrolling jumps instead of gliding for people who ask for less motion.
export function scrollBehavior(): ScrollBehavior {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
}

// Default length of a state change, in seconds. DESIGN_RULES.md caps all
// motion at 300ms.
export const DURATION = 0.2;
