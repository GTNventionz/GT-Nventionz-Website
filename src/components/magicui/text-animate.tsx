"use client";

import { memo } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";

export interface TextAnimateProps {
  children: string;
  duration?: number;
  delay?: number;
  once?: boolean;
  className?: string;
}

/**
 * Adapted from Magic UI Text Animate.
 *
 * GT Nventionz uses the source as one aria-hidden additive layer. The
 * semantic text and its stable, fully visible base stay owned by the wrapper,
 * so hydration never reverses from complete text to hidden text.
 */
function TextAnimateBase({
  children,
  duration = 0.72,
  delay = 0.08,
  once = true,
  className,
}: TextAnimateProps) {
  return (
    <motion.span
      data-testid="text-animate-visual"
      data-once={once ? "true" : "false"}
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 block text-ion/65",
        className,
      )}
      initial={{ opacity: 0, y: 16, filter: "blur(8px)" }}
      animate={{
        opacity: [0, 0.68, 0],
        y: [16, 0, 0],
        filter: ["blur(8px)", "blur(0px)", "blur(0px)"],
      }}
      transition={{
        delay,
        duration,
        ease: [0.16, 1, 0.3, 1],
        times: [0, 0.48, 1],
      }}
    >
      {children}
    </motion.span>
  );
}

export const TextAnimate = memo(TextAnimateBase);
