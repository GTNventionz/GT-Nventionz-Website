"use client";

import { memo } from "react";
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
    <span
      data-testid="text-animate-visual"
      data-once={once ? "true" : "false"}
      aria-hidden="true"
      className={cn(
        "brand-native-text-animate pointer-events-none absolute inset-0 block text-ion/65",
        className,
      )}
      style={
        {
          "--brand-text-duration": `${duration}s`,
          "--brand-text-delay": `${delay}s`,
        } as React.CSSProperties
      }
    >
      {children}
    </span>
  );
}

export const TextAnimate = memo(TextAnimateBase);
