"use client";

import { motion, type MotionStyle } from "motion/react";
import { cn } from "@/lib/utils";

export interface BorderBeamProps {
  className?: string;
  size?: number;
  duration?: number;
  delay?: number;
  colorFrom?: string;
  colorTo?: string;
  repeat?: number;
  borderWidth?: number;
}

/**
 * Adapted from Magic UI Border Beam with a finite default and token-safe
 * colours. Its owning wrapper unmounts it when the single pass finishes.
 */
export function BorderBeam({
  className,
  size = 72,
  duration = 1.55,
  delay = 0,
  colorFrom = "var(--primary)",
  colorTo = "var(--ion)",
  repeat = 0,
  borderWidth = 1,
}: BorderBeamProps) {
  return (
    <div
      data-testid="border-beam"
      data-repeat={repeat}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      style={
        {
          "--border-beam-width": `${borderWidth}px`,
          "--color-from": colorFrom,
          "--color-to": colorTo,
        } as React.CSSProperties
      }
    >
      <div className="absolute inset-0 border border-foreground/22" />
      <motion.div
        className={cn(
          "absolute aspect-square rounded-full bg-linear-to-l from-(--color-from) via-(--color-to) to-transparent",
          className,
        )}
        style={
          {
            width: size,
            offsetPath: "rect(0 auto auto 0 round 0px)",
            filter: "blur(0.5px)",
          } as MotionStyle
        }
        initial={{ offsetDistance: "0%", opacity: 0 }}
        animate={{ offsetDistance: "100%", opacity: [0, 1, 0] }}
        transition={{
          duration,
          delay,
          repeat,
          ease: [0.16, 1, 0.3, 1],
          times: [0, 0.18, 1],
        }}
      />
    </div>
  );
}
