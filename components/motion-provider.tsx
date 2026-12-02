"use client";

import { MotionConfig } from "framer-motion";

// With "user", every framer-motion animation follows the reduced-motion
// setting: movement, scaling and rotation are skipped, fades still run.
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
