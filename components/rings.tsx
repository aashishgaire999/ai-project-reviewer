"use client";

import { motion } from "framer-motion";
import { DURATION, EASE } from "@/lib/motion";

const RING_COLORS = ["var(--ring-1)", "var(--ring-2)", "var(--ring-3)", "var(--ring-4)"];

// Concentric progress rings, one per score (0-10). They draw once, quickly,
// when they first appear; that is the only motion.
export function Rings({
  values,
  size = 220,
  stroke = 18,
  gap = 6,
  children,
}: {
  values: number[];
  size?: number;
  stroke?: number;
  gap?: number;
  children?: React.ReactNode;
}) {
  const center = size / 2;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} className="h-full w-full -rotate-90" aria-hidden>
        {values.map((value, i) => {
          const r = center - stroke / 2 - i * (stroke + gap);
          if (r <= stroke / 2) return null;
          const progress = Math.max(0, Math.min(1, value / 10));
          return (
            <g key={i}>
              <circle cx={center} cy={center} r={r} fill="none" stroke={RING_COLORS[i % 4]} strokeOpacity={0.16} strokeWidth={stroke} />
              {progress > 0 && (
                <motion.circle
                  cx={center}
                  cy={center}
                  r={r}
                  fill="none"
                  stroke={RING_COLORS[i % 4]}
                  strokeWidth={stroke}
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: progress }}
                  transition={{ duration: DURATION, ease: EASE }}
                />
              )}
            </g>
          );
        })}
      </svg>
      {children && <div className="absolute inset-0 grid place-items-center">{children}</div>}
    </div>
  );
}
